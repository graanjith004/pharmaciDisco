/**
 * Demo backend for the customer store. It answers the same paths and shapes as
 * docs/API.md ("Customer store"), so setting VITE_API_URL swaps it out with no
 * screen changes. Like src/mock/server.ts, it keeps data in localStorage.
 */
import type { FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query'
import { CATEGORIES, PRODUCTS } from './data'
import type { Order, OrderLine, Prescription, ProductPage, ShopProfile, ShopProduct, Suggestion } from './types'
import { isPincode, matchScore } from './utils'

const KEY = 'medicart-demo-v1'
const LATENCY_MS = 220

interface ShopDb { profiles: Record<string, ShopProfile>; orders: (Order & { userId: string })[]; prescriptions: (Prescription & { userId: string })[] }
const empty = (): ShopDb => ({ profiles: {}, orders: [], prescriptions: [] })
let memory: ShopDb | null = null

function load(): ShopDb {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as ShopDb
  } catch { /* fall through to memory */ }
  return (memory ??= empty())
}
function save(db: ShopDb) {
  memory = db
  try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* memory only */ }
}
export function resetShopDemo() {
  memory = null
  try { localStorage.removeItem(KEY) } catch { /* nothing stored */ }
}

class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}
const fail = (status: number, message: string): never => { throw new HttpError(status, message) }

/** Schedule X is never sold online: this filter is the safety net behind the sample data. */
const sellable = () => PRODUCTS.filter((p) => p.schedule !== 'X')
const discount = (p: ShopProduct) => (p.mrp - p.price) / p.mrp

type Params = Record<string, string>

function listProducts(q: Params): ProductPage {
  const page = Math.max(Number(q.page) || 1, 1)
  const limit = Math.min(Math.max(Number(q.limit) || 12, 1), 50)
  const inCategory = sellable().filter((p) => !q.category || p.category === q.category)
  const matching = inCategory.map((p) => ({ p, s: matchScore(p, q.q) })).filter((x) => x.s > 0)
  const forms = q.form?.split(',')
  const brands = q.brand?.split(',')
  const hits = matching.filter(({ p }) =>
    (!q.minPrice || p.price >= Number(q.minPrice)) &&
    (!q.maxPrice || p.price <= Number(q.maxPrice)) &&
    (!q.minDiscount || discount(p) * 100 >= Number(q.minDiscount)) &&
    (q.inStock !== 'true' || p.stock > 0) &&
    (q.rx !== 'no' || !p.rxRequired) &&
    (q.rx !== 'yes' || p.rxRequired) &&
    (!forms || forms.includes(p.form)) &&
    (!brands || brands.includes(p.brand)))

  type Hit = (typeof hits)[number]
  const sorters: Record<string, (a: Hit, b: Hit) => number> = {
    relevance: (a, b) => b.s - a.s || b.p.popularity - a.p.popularity,
    popular: (a, b) => b.p.popularity - a.p.popularity,
    price_asc: (a, b) => a.p.price - b.p.price,
    price_desc: (a, b) => b.p.price - a.p.price,
    discount: (a, b) => discount(b.p) - discount(a.p),
    name: (a, b) => a.p.name.localeCompare(b.p.name),
  }
  hits.sort(sorters[q.sort] ?? sorters.relevance)

  // Facets come from the category + search match, before the other filters.
  const base = matching.map(({ p }) => p)
  const facets = {
    forms: [...new Set(base.map((p) => p.form))].sort(),
    brands: [...new Set(base.map((p) => p.brand))].sort(),
    priceMax: Math.max(0, ...base.map((p) => p.price)),
  }
  const start = (page - 1) * limit
  const items = hits.slice(start, start + limit).map(({ p }) => p)
  return { items, page, total: hits.length, hasMore: start + items.length < hits.length, facets }
}

function delivery(pincode?: string) {
  if (!pincode) return { deliverable: null, eta: null }
  // Demo rule: South India only (pincodes starting 5 or 6); Chennai (600xxx) the same day.
  if (!isPincode(pincode) || !/^[56]/.test(pincode)) return { deliverable: false, eta: null }
  return { deliverable: true, eta: pincode.startsWith('600') ? 'Today, by 9 PM' : 'Tomorrow' }
}

const blobToDataUrl = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const r = new FileReader()
  r.onload = () => resolve(String(r.result))
  r.onerror = reject
  r.readAsDataURL(blob)
})

type Body = Record<string, unknown>
interface Ctx { params: Params; body: unknown; userId: string; match: string[] }
type Handler = (c: Ctx) => unknown | Promise<unknown>

const routes: [string, RegExp, Handler][] = [
  ['GET', /^\/shop\/categories$/, () => {
    const counts: Record<string, number> = {}
    for (const p of sellable()) counts[p.category] = (counts[p.category] ?? 0) + 1
    return CATEGORIES.map((c) => ({ ...c, count: counts[c.id] ?? 0 }))
  }],

  ['GET', /^\/shop\/products\/suggest$/, ({ params }): Suggestion[] => sellable()
    .map((p) => ({ p, s: matchScore(p, params.q ?? '') }))
    .filter((x) => x.s > 1)
    .sort((a, b) => b.s - a.s)
    .slice(0, Number(params.limit ?? 6))
    .map(({ p }) => ({
      id: p.id, name: p.name, strength: p.strength, salt: p.salt, form: p.form,
      price: p.price, mrp: p.mrp, photo: p.photo, rxRequired: p.rxRequired, inStock: p.stock > 0,
    }))],

  ['GET', /^\/shop\/products$/, ({ params }) => listProducts(params)],

  ['GET', /^\/shop\/products\/([\w-]+)$/, ({ match: [id] }) =>
    sellable().find((p) => p.id === id) ?? fail(404, 'Product not found.')],

  ['POST', /^\/shop\/availability$/, ({ body }) => {
    const b = body as Body
    const p = sellable().find((x) => x.id === b.productId) ?? fail(404, 'Product not found.')
    const qty = Number(b.qty ?? 1)
    const pincode = b.pincode ? String(b.pincode) : ''
    const { deliverable, eta } = delivery(pincode)
    const availableQty = Math.min(p.stock, 10)
    const message = p.stock === 0 ? 'Out of stock right now'
      : qty > availableQty ? `Only ${availableQty} left`
      : deliverable === false ? `We don't deliver to ${pincode} yet`
      : 'In stock'
    return { productId: p.id, available: p.stock > 0 && qty <= availableQty && deliverable !== false, availableQty, deliverable, eta, message }
  }],

  ['POST', /^\/shop\/prescriptions$/, ({ body, userId }) => {
    const file = body instanceof FormData ? body.get('file') : null
    if (!(file instanceof Blob)) return fail(422, 'Choose a prescription file.')
    const db = load()
    const rec = { prescriptionId: `rx_${Date.now()}`, fileName: (file as File).name ?? 'prescription', status: 'pending_review' }
    db.prescriptions.push({ ...rec, userId })
    save(db)
    return rec
  }],

  ['GET', /^\/shop\/profile$/, ({ userId }) => load().profiles[userId] ?? null],

  ['PUT', /^\/shop\/profile$/, async ({ body, userId }) => {
    if (!(body instanceof FormData)) return fail(422, 'Send the profile as form data.')
    const db = load()
    const old = db.profiles[userId]
    const field = (k: string) => String(body.get(k) ?? '').trim()
    if (!field('name')) fail(422, 'Name is required.')
    const photo = body.get('photo')
    // A real backend stores the file and returns its URL; the demo keeps a data URL.
    const photoUrl = photo instanceof Blob ? await blobToDataUrl(photo) : old?.photoUrl ?? null
    const profile: ShopProfile = {
      userId, name: field('name'), email: field('email'), dob: field('dob'), gender: field('gender'),
      address: field('address'), city: field('city'), pincode: field('pincode'), photoUrl,
    }
    db.profiles[userId] = profile
    save(db)
    return profile
  }],

  ['POST', /^\/shop\/orders$/, ({ body, userId }) => {
    const b = body as { items: OrderLine[]; pincode: string; prescriptionIds?: string[] }
    if (!b.items?.length) fail(422, 'Your cart is empty.')
    if (delivery(b.pincode).deliverable !== true) fail(422, "We can't deliver to that pincode yet.")
    const needsRx = b.items.some((i) => PRODUCTS.find((p) => p.id === i.productId)?.rxRequired)
    if (needsRx && !b.prescriptionIds?.length) fail(422, 'Upload your prescription to order these medicines.')
    const db = load()
    const order: Order = {
      orderId: `ORD${Date.now().toString().slice(-8)}`, items: b.items, pincode: b.pincode,
      status: needsRx ? 'awaiting_pharmacist' : 'confirmed', createdAt: new Date().toISOString(),
    }
    db.orders.unshift({ ...order, userId })
    save(db)
    return order
  }],
]

export async function shopHandle(method: string, url: string, params: Params, body: unknown, token: string | null) {
  // The demo token is "demo.<userId>". The real API works out the customer from its own token.
  if (!token?.startsWith('demo.')) fail(401, 'Please sign in.')
  const userId = token!.slice(5)
  for (const [m, re, handler] of routes) {
    const match = m === method ? url.match(re) : null
    if (match) return handler({ params, body, userId, match: match.slice(1) })
  }
  return fail(404, 'Not found.')
}

export async function shopMockFetch(args: string | FetchArgs, token: string | null) {
  const { url, method = 'GET', params = {}, body } = typeof args === 'string' ? { url: args } : args
  await new Promise((r) => setTimeout(r, LATENCY_MS))
  const clean = Object.fromEntries(Object.entries(params as object)
    .filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]))
  try {
    // structuredClone keeps the sample data from being changed by the screens, like a real network would.
    return { data: structuredClone(await shopHandle(method, url.split('?')[0], clean, body, token)) }
  } catch (e) {
    if (e instanceof HttpError) return { error: { status: e.status, data: { message: e.message } } as FetchBaseQueryError }
    throw e
  }
}
