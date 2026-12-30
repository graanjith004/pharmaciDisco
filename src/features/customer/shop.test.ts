import { beforeEach, describe, expect, it } from 'vitest'
import { PRODUCTS } from './data'
import { resetShopDemo, shopHandle } from './mock'
import type { Availability, Order, ProductPage, ShopProfile, Suggestion } from './types'
import { computeTotals, discountPct, matchScore, subscriptionPrice } from './utils'

const T = 'demo.t1-c1'
const get = (url: string, params: Record<string, string> = {}) => shopHandle('GET', url, params, undefined, T)
const post = (url: string, body: unknown) => shopHandle('POST', url, {}, body, T)
const status = async (p: Promise<unknown>) => { try { await p; return 200 } catch (e) { return (e as { status: number }).status } }
const feverol = PRODUCTS.find((p) => p.id === 'p001')!

beforeEach(() => resetShopDemo())

describe('prices and search', () => {
  it('works out discounts and the subscription price', () => {
    expect(discountPct(34, 30)).toBe(12)
    expect(subscriptionPrice(feverol)).toBe(28.5)
    expect(computeTotals([{ product: feverol, qty: 2, subscribe: true }])).toMatchObject({
      mrpTotal: 68, subscriptionSaving: 3, offerDiscount: 8, totalSaving: 11, delivery: 49, payable: 106,
    })
  })
  it('finds a brand by its salt name, and ranks the name higher', () => {
    expect(matchScore(feverol, 'paracetamol')).toBeGreaterThan(1)
    expect(matchScore(feverol, 'feverol')).toBeGreaterThan(matchScore(feverol, 'paracetamol'))
    expect(matchScore(feverol, 'paracetamol syrup')).toBe(0)
  })
  it('never lists Schedule X, and flags H and H1 as prescription', () => {
    expect(PRODUCTS.some((p) => p.schedule === 'X')).toBe(false)
    for (const p of PRODUCTS) expect(p.rxRequired).toBe(p.schedule === 'H' || p.schedule === 'H1')
  })
})

describe('customer store demo API', () => {
  it('needs a signed-in customer', async () => {
    expect(await status(shopHandle('GET', '/shop/categories', {}, undefined, null))).toBe(401)
  })
  it('filters by category, sorts and pages', async () => {
    const d = await get('/shop/products', { category: 'diabetes', sort: 'price_asc' }) as ProductPage
    expect(d.items.every((p) => p.category === 'diabetes')).toBe(true)
    expect(d.items.map((p) => p.price)).toEqual([...d.items].map((p) => p.price).sort((a, b) => a - b))
    const all = await get('/shop/products', { page: '1', limit: '12' }) as ProductPage
    expect(all.items).toHaveLength(12)
    expect(all.hasMore).toBe(true)
  })
  it('suggests tablets by salt', async () => {
    const hits = await get('/shop/products/suggest', { q: 'metformin' }) as Suggestion[]
    expect(hits[0].name).toMatch(/Metsafe/)
  })
  it('checks stock and delivery before adding to cart', async () => {
    expect((await post('/shop/availability', { productId: 'p014', qty: 1, pincode: '600001' }) as Availability).available).toBe(false)
    expect(await post('/shop/availability', { productId: 'p001', qty: 1, pincode: '110001' })).toMatchObject({ available: false, deliverable: false })
    expect(await post('/shop/availability', { productId: 'p001', qty: 1, pincode: '600001' })).toMatchObject({ available: true, eta: 'Today, by 9 PM' })
  })
  it('blocks a prescription order with no prescription', async () => {
    expect(await status(post('/shop/orders', { items: [{ productId: 'p038', qty: 1, subscribe: false }], pincode: '600001' }))).toBe(422)
    const ok = await post('/shop/orders', { items: [{ productId: 'p038', qty: 1, subscribe: false }], pincode: '600001', prescriptionIds: ['rx_1'] }) as Order
    expect(ok.status).toBe('awaiting_pharmacist')
  })
  it('saves the profile for this customer only', async () => {
    const form = new FormData()
    for (const [k, v] of Object.entries({ name: 'Meena Raj', email: 'm@x.in', dob: '1995-01-01', gender: '', address: '1 Main St', city: 'Chennai', pincode: '600001' })) form.append(k, v)
    expect(await shopHandle('PUT', '/shop/profile', {}, form, T)).toMatchObject({ name: 'Meena Raj', userId: 't1-c1' })
    expect((await get('/shop/profile') as ShopProfile).city).toBe('Chennai')
    expect(await shopHandle('GET', '/shop/profile', {}, undefined, 'demo.someone-else')).toBeNull()
  })
})
