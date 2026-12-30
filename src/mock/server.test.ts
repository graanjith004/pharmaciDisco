import { beforeEach, describe, expect, it } from 'vitest'
import type { Page, Product, Session, Store, Tenant } from '../api/types'
import { handle, resetDemo } from './server'

const login = (email: string) => (handle('POST', '/auth/login', {}, { email, password: 'demo1234' }, null) as Session).token
const status = (fn: () => unknown) => { try { fn(); return 200 } catch (e) { return (e as { status: number }).status } }
let admin: string, tenant: string, staff: string

beforeEach(() => {
  resetDemo()
  admin = login('admin@retail.test')
  tenant = login('tenant@retail.test')
  staff = login('user@retail.test')
})

describe('who can see what', () => {
  it('matches the wireframe totals', () => {
    expect(handle('GET', '/admin/stats', {}, {}, admin)).toEqual({ tenants: 12, stores: 18, inactive: 2 })
  })
  it('keeps admin data from everyone else', () => {
    for (const token of [tenant, staff]) {
      expect(status(() => handle('GET', '/tenants', {}, {}, token))).toBe(403)
      expect(status(() => handle('PATCH', '/tenants/t2', {}, { status: 'Inactive' }, token))).toBe(403)
    }
    expect(status(() => handle('GET', '/tenants', {}, {}, null))).toBe(401)
  })
  it('keeps tenants apart', () => {
    const stores = handle('GET', '/stores', {}, {}, tenant) as Page<Store>
    expect(stores.items.every((s) => s.tenantId === 't1')).toBe(true)
    expect(status(() => handle('PATCH', '/stores/t2s1', {}, { name: 'Mine' }, tenant))).toBe(404)
    expect(status(() => handle('DELETE', '/products/t2s1p0', {}, {}, tenant))).toBe(404)
  })
  it('lets staff change stock but not prices', () => {
    expect(status(() => handle('PATCH', '/products/t1s1p0', {}, { stock: 9 }, staff))).toBe(200)
    expect(status(() => handle('PATCH', '/products/t1s1p0', {}, { price: 1 }, staff))).toBe(403)
  })
  it('signs out a deactivated tenant and its staff', () => {
    handle('PATCH', '/tenants/t1', {}, { status: 'Inactive' }, admin)
    expect(status(() => handle('GET', '/stores', {}, {}, tenant))).toBe(401)
    expect(status(() => handle('GET', '/products', {}, {}, staff))).toBe(401)
    expect(status(() => login('tenant@retail.test'))).toBe(403)
  })
})

describe('changes', () => {
  it('creates a tenant whose owner can sign in', () => {
    const body = { business: 'New Meds', ownerEmail: 'n@new.test', region: 'North Zone', stores: 2 }
    expect((handle('POST', '/tenants', {}, body, admin) as Tenant).stores).toBe(2)
    expect(login('n@new.test')).toBeTruthy()
    expect(status(() => handle('POST', '/tenants', {}, body, admin))).toBe(409)
  })
  it('takes sold items out of stock, and refuses to oversell', () => {
    const stock = () => (handle('GET', '/products', { search: 'ORS' }, {}, staff) as Page<Product>).items[0].stock
    expect(stock()).toBe(8)
    handle('POST', '/sales', {}, { lines: [{ productId: 't1s1p2', qty: 3 }] }, staff)
    expect(stock()).toBe(5)
    expect(status(() => handle('POST', '/sales', {}, { lines: [{ productId: 't1s1p2', qty: 6 }] }, staff))).toBe(409)
    expect(stock()).toBe(5)
  })
})

describe('customers', () => {
  it('lets the demo customer sign in', () => {
    const s = handle('POST', '/auth/login', {}, { email: 'customer@retail.test', password: 'demo1234' }, null) as Session
    expect(s.user.role).toBe('customer')
  })
  it('lets a tenant add and deactivate customers, and no one else', () => {
    const made = handle('POST', '/customers', {}, { name: 'New Shopper', email: 'new@shop.test' }, tenant) as { id: string; role: string }
    expect(made.role).toBe('customer')
    const list = handle('GET', '/customers', {}, {}, tenant) as Page<{ id: string; tenantId: string }>
    expect(list.items.every((u) => u.tenantId === 't1')).toBe(true)
    expect(list.items.some((u) => u.id === made.id)).toBe(true)
    handle('PATCH', `/customers/${made.id}`, {}, { status: 'Inactive' }, tenant)
    expect(status(() => handle('POST', '/auth/login', {}, { email: 'new@shop.test', password: 'demo1234' }, null))).toBe(403)
    expect(status(() => handle('GET', '/customers', {}, {}, staff))).toBe(403)
  })
  it('keeps customers out of the back office', () => {
    const c = login('customer@retail.test')
    for (const path of ['/products', '/sales', '/users', '/tenant/stats']) expect(status(() => handle('GET', path, {}, {}, c))).toBe(403)
  })
})
