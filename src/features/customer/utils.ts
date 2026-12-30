// Pure helpers for the customer store: easy to unit test, no React here.
import type { ShopProduct } from './types'

type Priced = Pick<ShopProduct, 'mrp' | 'price' | 'subscription'>

// ---- Prices ----
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 })
const round = (n: number) => Math.round(n * 100) / 100

export const formatINR = (n: number) => inr.format(round(n))
export const discountPct = (mrp: number, price: number) => (mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0)

/** Price for one unit when the customer subscribes (monthly repeat order). */
export const subscriptionPrice = (p: Priced) =>
  p.subscription?.eligible ? round(p.price * (1 - p.subscription.extraPct / 100)) : p.price
export const subscriptionSaving = (p: Priced) => round(p.price - subscriptionPrice(p))

export const FREE_DELIVERY_ABOVE = 499
export const DELIVERY_FEE = 49

export interface Totals {
  mrpTotal: number; offerDiscount: number; subscriptionSaving: number; totalSaving: number; delivery: number; payable: number
}

export function computeTotals(lines: { product: Priced; qty: number; subscribe: boolean }[]): Totals {
  let mrpTotal = 0, itemTotal = 0, subSaving = 0
  for (const { product, qty, subscribe } of lines) {
    mrpTotal += product.mrp * qty
    const unit = subscribe ? subscriptionPrice(product) : product.price
    itemTotal += unit * qty
    if (subscribe) subSaving += (product.price - unit) * qty
  }
  const delivery = itemTotal === 0 || itemTotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE
  return {
    mrpTotal: round(mrpTotal),
    offerDiscount: round(mrpTotal - itemTotal - subSaving),
    subscriptionSaving: round(subSaving),
    totalSaving: round(mrpTotal - itemTotal),
    delivery,
    payable: round(itemTotal + delivery),
  }
}

// ---- Search ----
export const normalize = (s: unknown) =>
  String(s ?? '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()

/**
 * How well a product matches the query (0 = no match). Name prefix beats salt
 * (composition) beats tags, so "paracetamol" finds Feverol 650 by its salt.
 */
export function matchScore(p: Pick<ShopProduct, 'name' | 'salt' | 'tags' | 'strength' | 'popularity'>, query?: string) {
  const q = normalize(query)
  if (!q) return 1
  const name = normalize(p.name), salt = normalize(p.salt), tags = normalize(p.tags?.join(' '))
  const hay = `${name} ${salt} ${tags} ${normalize(p.strength)}`
  if (!q.split(' ').every((w) => hay.includes(w))) return 0
  let score = 1
  if (name.startsWith(q)) score += 100
  else if (name.includes(q)) score += 60
  if (salt.startsWith(q)) score += 50
  else if (salt.includes(q)) score += 30
  if (tags.includes(q)) score += 10
  return score + (p.popularity ?? 0) / 100
}

/** Split text so the UI can bold the part that matched. */
export function highlightParts(text: string, query: string) {
  const q = query.trim()
  const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1
  if (i === -1) return [{ text, hit: false }]
  return [
    { text: text.slice(0, i), hit: false },
    { text: text.slice(i, i + q.length), hit: true },
    { text: text.slice(i + q.length), hit: false },
  ].filter((part) => part.text)
}

// ---- Validation ----
export const isPincode = (v: string) => /^[1-9]\d{5}$/.test(v)
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

export const PRESCRIPTION_TYPES = ['image/jpeg', 'image/png', 'application/pdf']
export const MAX_PRESCRIPTION_MB = 5

export function checkPrescriptionFile(file?: File | null) {
  if (!file) return 'Choose a file.'
  if (!PRESCRIPTION_TYPES.includes(file.type)) return 'Use a JPG, PNG or PDF file.'
  if (file.size > MAX_PRESCRIPTION_MB * 1024 * 1024) return `File must be under ${MAX_PRESCRIPTION_MB} MB.`
  return null
}

// ---- Images ----
/** Shrink a profile photo before upload: a 4 MB phone photo becomes a ~40 KB 512px JPEG. */
export async function resizeImage(file: File, maxSize = 512, quality = 0.85): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), 'image/jpeg', quality))
}
