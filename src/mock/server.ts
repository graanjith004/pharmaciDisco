/**
 * Demo backend. It follows docs/API.md, including who may see and change what,
 * so the screens behave the same when the real API replaces it.
 * Data lives in localStorage, which lets two tabs with different roles see each other's changes.
 */
import type { FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query'
import type { LogAction, Page, Role, SaleLine, Status, User } from '../api/types'
import { CUSTOMERS, DEMO_PASSWORD, seed, type Db } from './seed'

const KEY = 'retail-demo-db-v1'
let memory: Db | null = null

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return withCustomers(JSON.parse(raw) as Db)
  } catch { /* fall through to memory */ }
  return (memory ??= seed())
}
/** Browsers that saved the demo before customers existed get the demo customers added. */
function withCustomers(db: Db): Db {
  if (!db.users.some((u) => u.role === 'customer')) {
    CUSTOMERS.forEach(([name, email], i) => {
      if (!db.users.some((u) => u.email === email))
        db.users.push({ id: `t1-c${i + 1}`, name, email, role: 'customer', status: 'Active', tenantId: 't1', updatedAt: now() })
    })
  }
  return db
}
function save(db: Db) {
  memory = db
  try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* memory only */ }
}
export function resetDemo() {
  memory = null
  try { localStorage.removeItem(KEY) } catch { /* nothing stored */ }
}

class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}
const fail = (status: number, message: string): never => { throw new HttpError(status, message) }

type Body = Record<string, unknown>
interface Ctx { db: Db; me: User; params: URLSearchParams; body: Body; id: string }

const uid = () => crypto.randomUUID()
const now = () => new Date().toISOString()
const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString()
const sum = (xs: { total: number }[]) => xs.reduce((n, x) => n + x.total, 0)

const text = (b: Body, key: string, label: string) => {
  const v = String(b[key] ?? '').trim()
  return v || fail(422, `${label} is required.`)
}
const number = (b: Body, key: string, label: string, min = 0, whole = true) => {
  const v = Number(b[key])
  if (b[key] === '' || !Number.isFinite(v) || v < min || (whole && !Number.isInteger(v)))
    fail(422, `${label} must be ${whole ? 'a whole number' : 'a number'}, ${min} or more.`)
  return v
}
const statusOf = (v: unknown): Status =>
  v === 'Active' || v === 'Inactive' ? v : fail(422, 'Status must be Active or Inactive.')

function log({ db, me }: Pick<Ctx, 'db' | 'me'>, action: LogAction, message: string, tenantId = me.tenantId) {
  const at = now()
  db.logs.unshift({ id: uid(), action, message, actor: me.name, tenantId, createdAt: at, updatedAt: at })
  db.logs.length = Math.min(db.logs.length, 300)
}

function paginate<T>(rows: T[], { params }: Ctx, searchIn: (row: T) => string): Page<T> {
  const q = (params.get('search') ?? '').trim().toLowerCase()
  const status = params.get('status')
  const page = Math.max(Number(params.get('page')) || 1, 1)
  const pageSize = Math.min(Math.max(Number(params.get('pageSize')) || 10, 1), 100)
  const hits = rows.filter((r) =>
    (!q || searchIn(r).toLowerCase().includes(q)) &&
    (!status || (r as { status?: string }).status === status))
  return { items: hits.slice((page - 1) * pageSize, page * pageSize), total: hits.length, page, pageSize }
}

const find = <T extends { id: string }>(rows: T[], id: unknown, label: string): T =>
  rows.find((r) => r.id === id) ?? fail(404, `${label} not found.`)
const uniqueEmail = (db: Db, email: string) => {
  if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) fail(409, 'That email is already in use.')
  return email
}

// What each role may see. Every read and write below starts from one of these.
const tenantName = (db: Db, id?: string) => db.tenants.find((t) => t.id === id)?.business ?? ''
const storeName = (db: Db, id?: string) => db.stores.find((s) => s.id === id)?.name ?? ''
const myStores = ({ db, me }: Ctx) => me.role === 'admin' ? db.stores : db.stores.filter((s) => s.tenantId === me.tenantId)
const myProducts = ({ db, me }: Ctx) =>
  db.products.filter((p) => p.tenantId === me.tenantId && (me.role === 'tenant' || p.storeId === me.storeId))
const myStaff = ({ db, me }: Ctx) => db.users.filter((u) => u.role === 'user' && u.tenantId === me.tenantId)
const myCustomers = ({ db, me }: Ctx) => db.users.filter((u) => u.role === 'customer' && u.tenantId === me.tenantId)

const showTenant = (db: Db, t: Db['tenants'][number]) =>
  ({ ...t, stores: db.stores.filter((s) => s.tenantId === t.id).length })
const showStore = (db: Db, s: Db['stores'][number]) => ({ ...s, tenantName: tenantName(db, s.tenantId) })
const showUser = (db: Db, u: User) =>
  ({ ...u, tenantName: tenantName(db, u.tenantId), storeName: storeName(db, u.storeId) })
const showProduct = (db: Db, p: Db['products'][number]) => ({
  ...p, storeName: storeName(db, p.storeId), status: p.stock <= p.reorderAt ? 'Low' : 'Ok',
})

type Handler = (ctx: Ctx) => unknown
const routes: Record<string, [Role[], Handler]> = {
  'PATCH /me': [['admin', 'tenant', 'user', 'customer'], ({ db, me, body }) => {
    me.name = text(body, 'name', 'Name')
    me.updatedAt = now()
    return showUser(db, me)
  }],

  'GET /admin/stats': [['admin'], ({ db }) => ({
    tenants: db.tenants.length,
    stores: db.stores.length,
    inactive: db.tenants.filter((t) => t.status === 'Inactive').length,
  })],
  'GET /tenant/stats': [['tenant'], (c) => {
    const sales = c.db.sales.filter((s) => s.tenantId === c.me.tenantId)
    const week = Array.from({ length: 7 }, (_, i) => {
      const d = new Date()
      d.setHours(12, 0, 0, 0)
      d.setDate(d.getDate() - 6 + i)
      return {
        date: d.toISOString(),
        total: sum(sales.filter((s) => new Date(s.createdAt).toDateString() === d.toDateString())),
      }
    })
    return {
      stores: myStores(c).length,
      staff: myStaff(c).filter((u) => u.status === 'Active').length,
      customers: myCustomers(c).filter((u) => u.status === 'Active').length,
      lowStock: myProducts(c).filter((p) => p.stock <= p.reorderAt).length,
      revenueToday: week[6].total,
      week,
    }
  }],
  'GET /user/stats': [['user'], (c) => {
    const today = c.db.sales.filter((s) => s.userId === c.me.id && isToday(s.createdAt))
    return {
      salesToday: today.length,
      revenueToday: sum(today),
      lowStock: myProducts(c).filter((p) => p.stock <= p.reorderAt).length,
    }
  }],

  'GET /tenants': [['admin'], (c) =>
    paginate(c.db.tenants.map((t) => showTenant(c.db, t)), c, (t) => `${t.business} ${t.region} ${t.ownerEmail}`)],
  'POST /tenants': [['admin'], (c) => {
    const { db, body } = c
    const business = text(body, 'business', 'Business name')
    const ownerEmail = uniqueEmail(db, text(body, 'ownerEmail', 'Owner email'))
    const count = number(body, 'stores', 'Stores', 1)
    if (count > 99) fail(422, 'Stores must be 99 or fewer.')
    const tenant = {
      id: uid(), business, ownerEmail, region: text(body, 'region', 'Region'),
      status: statusOf(body.status ?? 'Active'), updatedAt: now(),
    }
    db.tenants.unshift(tenant)
    db.users.push({ id: uid(), name: `${business} Owner`, email: ownerEmail, role: 'tenant', status: 'Active', tenantId: tenant.id, updatedAt: now() })
    for (let n = 1; n <= count; n++)
      db.stores.unshift({ id: uid(), name: `${business} Store ${n}`, city: 'Not set', tenantId: tenant.id, status: 'Active', updatedAt: now() })
    log(c, 'create', `${business} created`, tenant.id)
    return showTenant(db, tenant)
  }],
  'PATCH /tenants/:id': [['admin'], (c) => {
    const t = find(c.db.tenants, c.id, 'Tenant')
    if ('business' in c.body) t.business = text(c.body, 'business', 'Business name')
    if ('region' in c.body) t.region = text(c.body, 'region', 'Region')
    if ('status' in c.body) t.status = statusOf(c.body.status)
    t.updatedAt = now()
    log(c, 'update', 'status' in c.body ? `${t.business} set to ${t.status}` : `${t.business} details updated`, t.id)
    return showTenant(c.db, t)
  }],

  'GET /stores': [['admin', 'tenant'], (c) =>
    paginate(myStores(c).map((s) => showStore(c.db, s)), c, (s) => `${s.name} ${s.city} ${s.tenantName}`)],
  'POST /stores': [['tenant'], (c) => {
    const s = {
      id: uid(), name: text(c.body, 'name', 'Store name'), city: text(c.body, 'city', 'City'),
      tenantId: c.me.tenantId!, status: 'Active' as const, updatedAt: now(),
    }
    c.db.stores.unshift(s)
    log(c, 'create', `Store ${s.name} added`)
    return showStore(c.db, s)
  }],
  'PATCH /stores/:id': [['admin', 'tenant'], (c) => {
    const s = find(myStores(c), c.id, 'Store')
    if ('name' in c.body) s.name = text(c.body, 'name', 'Store name')
    if ('city' in c.body) s.city = text(c.body, 'city', 'City')
    if ('status' in c.body) s.status = statusOf(c.body.status)
    s.updatedAt = now()
    log(c, 'update', 'status' in c.body ? `Store ${s.name} set to ${s.status}` : `Store ${s.name} details updated`, s.tenantId)
    return showStore(c.db, s)
  }],

  'GET /users': [['tenant'], (c) =>
    paginate(myStaff(c).map((u) => showUser(c.db, u)), c, (u) => `${u.name} ${u.email} ${u.storeName}`)],
  'POST /users': [['tenant'], (c) => {
    const u: User = {
      id: uid(), name: text(c.body, 'name', 'Name'), email: uniqueEmail(c.db, text(c.body, 'email', 'Email')),
      storeId: find(myStores(c), c.body.storeId, 'Store').id,
      role: 'user', status: 'Active', tenantId: c.me.tenantId, updatedAt: now(),
    }
    c.db.users.unshift(u)
    log(c, 'create', `${u.name} added to staff`)
    return showUser(c.db, u)
  }],
  'PATCH /users/:id': [['tenant'], (c) => {
    const u = find(myStaff(c), c.id, 'Staff member')
    if ('name' in c.body) u.name = text(c.body, 'name', 'Name')
    if ('storeId' in c.body) u.storeId = find(myStores(c), c.body.storeId, 'Store').id
    if ('status' in c.body) u.status = statusOf(c.body.status)
    u.updatedAt = now()
    log(c, 'update', 'status' in c.body ? `${u.name} set to ${u.status}` : `${u.name} details updated`)
    return showUser(c.db, u)
  }],

  // Online customers: created and managed by the tenant, the same way as staff, but with no store.
  'GET /customers': [['tenant'], (c) =>
    paginate(myCustomers(c).map((u) => showUser(c.db, u)), c, (u) => `${u.name} ${u.email}`)],
  'POST /customers': [['tenant'], (c) => {
    const u: User = {
      id: uid(), name: text(c.body, 'name', 'Name'), email: uniqueEmail(c.db, text(c.body, 'email', 'Email')),
      role: 'customer', status: 'Active', tenantId: c.me.tenantId, updatedAt: now(),
    }
    c.db.users.unshift(u)
    log(c, 'create', `${u.name} added as a customer`)
    return showUser(c.db, u)
  }],
  'PATCH /customers/:id': [['tenant'], (c) => {
    const u = find(myCustomers(c), c.id, 'Customer')
    if ('name' in c.body) u.name = text(c.body, 'name', 'Name')
    if ('status' in c.body) u.status = statusOf(c.body.status)
    u.updatedAt = now()
    log(c, 'update', 'status' in c.body ? `Customer ${u.name} set to ${u.status}` : `Customer ${u.name} details updated`)
    return showUser(c.db, u)
  }],

  'GET /products': [['tenant', 'user'], (c) =>
    paginate(myProducts(c).map((p) => showProduct(c.db, p)), c, (p) => `${p.name} ${p.category} ${p.storeName}`)],
  'POST /products': [['tenant'], (c) => {
    const p = {
      id: uid(), name: text(c.body, 'name', 'Product name'), category: text(c.body, 'category', 'Category'),
      price: number(c.body, 'price', 'Price', 0, false), stock: number(c.body, 'stock', 'Stock'),
      reorderAt: number(c.body, 'reorderAt', 'Reorder level'),
      storeId: find(myStores(c), c.body.storeId, 'Store').id, tenantId: c.me.tenantId!, updatedAt: now(),
    }
    c.db.products.unshift(p)
    log(c, 'create', `${p.name} added to ${storeName(c.db, p.storeId)}`)
    return showProduct(c.db, p)
  }],
  'PATCH /products/:id': [['tenant', 'user'], (c) => {
    const p = find(myProducts(c), c.id, 'Product')
    if (c.me.role === 'user' && Object.keys(c.body).some((k) => k !== 'stock')) fail(403, 'Staff can only change stock.')
    if ('name' in c.body) p.name = text(c.body, 'name', 'Product name')
    if ('category' in c.body) p.category = text(c.body, 'category', 'Category')
    if ('price' in c.body) p.price = number(c.body, 'price', 'Price', 0, false)
    if ('reorderAt' in c.body) p.reorderAt = number(c.body, 'reorderAt', 'Reorder level')
    if ('stock' in c.body) p.stock = number(c.body, 'stock', 'Stock')
    p.updatedAt = now()
    log(c, 'update', c.me.role === 'user' ? `${p.name} stock changed to ${p.stock}` : `${p.name} updated`)
    return showProduct(c.db, p)
  }],
  'DELETE /products/:id': [['tenant'], (c) => {
    const p = find(myProducts(c), c.id, 'Product')
    c.db.products = c.db.products.filter((x) => x !== p)
    log(c, 'delete', `${p.name} deleted from ${storeName(c.db, p.storeId)}`)
    return null
  }],

  'GET /sales': [['user'], (c) =>
    paginate(c.db.sales.filter((s) => s.userId === c.me.id), c, (s) => s.lines.map((l) => l.name).join(' '))],
  'POST /sales': [['user'], (c) => {
    if (c.db.stores.find((s) => s.id === c.me.storeId)?.status !== 'Active') fail(403, 'This store is inactive, so it cannot sell.')
    const asked = (c.body.lines ?? []) as { productId: string; qty: number }[]
    if (!asked.length) fail(422, 'Add at least one product.')
    // Check everything before changing anything. Prices come from the server, never the client.
    const picked = asked.map(({ productId, qty }) => {
      const product = find(myProducts(c), productId, 'Product')
      if (!Number.isInteger(qty) || qty < 1) fail(422, 'Quantity must be 1 or more.')
      if (qty > product.stock) fail(409, `Only ${product.stock} of ${product.name} left.`)
      return { product, qty }
    })
    const at = now()
    const lines: SaleLine[] = picked.map(({ product: p, qty }) => {
      p.stock -= qty
      p.updatedAt = at
      return { productId: p.id, name: p.name, qty, price: p.price }
    })
    const total = Math.round(lines.reduce((n, l) => n + l.qty * l.price * 100, 0)) / 100
    const sale = { id: uid(), tenantId: c.me.tenantId!, storeId: c.me.storeId!, userId: c.me.id, userName: c.me.name, lines, total, createdAt: at, updatedAt: at }
    c.db.sales.unshift(sale)
    log(c, 'sale', `Sale of ₹${total} at ${storeName(c.db, c.me.storeId)}`)
    return sale
  }],

  'GET /audit-logs': [['admin', 'tenant'], (c) =>
    paginate(c.db.logs.filter((l) => c.me.role === 'admin' || l.tenantId === c.me.tenantId), c,
      (l) => `${l.message} ${l.actor} ${l.action}`)],
}

const blocked = (db: Db, u: User) =>
  u.status === 'Inactive' || (!!u.tenantId && db.tenants.find((t) => t.id === u.tenantId)?.status === 'Inactive')

export function handle(method: string, url: string, params: object, body: Body, token: string | null): unknown {
  const db = load()
  const search = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))
  let result: unknown

  if (`${method} ${url}` === 'POST /auth/login') {
    const user = db.users.find((u) => u.email.toLowerCase() === String(body.email ?? '').trim().toLowerCase())
    if (!user || body.password !== DEMO_PASSWORD) return fail(400, 'Email or password is incorrect.')
    if (blocked(db, user)) fail(403, 'This account is inactive. Contact your administrator.')
    log({ db, me: user }, 'login', `${user.name} signed in`)
    result = { token: `demo.${user.id}`, user: showUser(db, user) }
  } else {
    const me = db.users.find((u) => `demo.${u.id}` === token)
    if (!me || blocked(db, me)) return fail(401, 'Please sign in.')
    const [, root, id] = url.split('/')
    const route = routes[`${method} ${url}`] ?? routes[`${method} /${root}/:id`] ?? fail(404, 'Not found.')
    if (!route[0].includes(me.role)) fail(403, 'You do not have access to this.')
    result = route[1]({ db, me, params: search, body, id })
  }
  if (method !== 'GET') save(db)
  return result
}

export async function mockFetch(args: string | FetchArgs, token: string | null) {
  const { url, method = 'GET', params = {}, body = {} } = typeof args === 'string' ? { url: args } : args
  await new Promise((r) => setTimeout(r, 180)) // enough delay to see loading states
  try {
    return { data: structuredClone(handle(method, url, params, body as Body, token)) }
  } catch (e) {
    if (e instanceof HttpError) return { error: { status: e.status, data: { message: e.message } } as FetchBaseQueryError }
    throw e
  }
}
