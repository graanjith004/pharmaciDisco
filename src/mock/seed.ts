import type { AuditLog, Product, Role, Sale, Status, Store, Tenant, User } from '../api/types'

export interface Db {
  tenants: Omit<Tenant, 'stores'>[]
  stores: Omit<Store, 'tenantName'>[]
  users: User[]
  products: (Omit<Product, 'storeName'> & { tenantId: string })[]
  sales: (Sale & { tenantId: string; storeId: string; userId: string })[]
  logs: (AuditLog & { tenantId?: string })[]
}

export const DEMO_PASSWORD = 'demo1234'

// 12 tenants, 18 stores, 2 inactive: the numbers in the wireframe.
const TENANTS: [string, number, Status, string][] = [
  ['ABC Pharmacy', 3, 'Active', 'North Zone'],
  ['XYZ Medicals', 2, 'Active', 'Central Hub'],
  ['Sri Medicals', 1, 'Inactive', 'South Zone'],
  ['MedPlus Care', 2, 'Active', 'Metro East'],
  ['Lakshmi Pharma', 2, 'Active', 'South Zone'],
  ['City Health Mart', 2, 'Active', 'Central Hub'],
  ['Green Cross Drugs', 1, 'Active', 'North Zone'],
  ['Wellness Corner', 1, 'Active', 'Metro East'],
  ['Annai Medicals', 1, 'Inactive', 'South Zone'],
  ['LifeLine Pharmacy', 1, 'Active', 'North Zone'],
  ['Apex Medicos', 1, 'Active', 'Central Hub'],
  ['Nila Drug House', 1, 'Active', 'South Zone'],
]
const CITIES = ['Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Trichy', 'Vellore']
const PRODUCTS: [string, string, number, number][] = [
  ['Paracetamol 500mg', 'Pain relief', 22, 140],
  ['Cetirizine 10mg', 'Allergy', 35, 64],
  ['ORS Sachet', 'Hydration', 21, 8],
  ['Vitamin C 500mg', 'Vitamins', 90, 52],
  ['Digital Thermometer', 'Devices', 199, 5],
  ['Antiseptic Liquid 100ml', 'First aid', 68, 31],
  ['Cotton Bandage', 'First aid', 40, 77],
  ['Cough Syrup 100ml', 'Cold & flu', 110, 24],
]
const DAY = 86_400_000

/** Online shoppers of ABC Pharmacy. The first one is the demo customer. */
export const CUSTOMERS: [string, string][] = [
  ['Meena Raj', 'customer@retail.test'],
  ['Karthik S', 'karthik@shop.test'],
  ['Fathima N', 'fathima@shop.test'],
]

export function seed(now = Date.now()): Db {
  const ago = (ms: number) => new Date(now - ms).toISOString()
  const db: Db = { tenants: [], stores: [], users: [], products: [], sales: [], logs: [] }
  const person = (id: string, name: string, email: string, role: Role, at: Partial<User> = {}) =>
    db.users.push({ id, name, email, role, status: 'Active', updatedAt: ago(DAY), ...at })

  person('admin', 'Platform Admin', 'admin@retail.test', 'admin')
  TENANTS.forEach(([business, count, status, region], i) => {
    const id = `t${i + 1}`
    const slug = business.toLowerCase().replaceAll(' ', '')
    const ownerEmail = i === 0 ? 'tenant@retail.test' : `owner@${slug}.test`
    const updatedAt = ago(DAY + i * 3_600_000)
    db.tenants.push({ id, business, region, ownerEmail, status, updatedAt })
    person(`${id}-owner`, i === 0 ? 'Asha Kumar' : `${business} Owner`, ownerEmail, 'tenant', { tenantId: id })
    for (let n = 1; n <= count; n++) {
      const storeId = `${id}s${n}`
      const city = CITIES[(i + n - 1) % CITIES.length]
      db.stores.push({ id: storeId, name: `${business} ${city}`, city, tenantId: id, status: 'Active', updatedAt })
      person(`${storeId}-staff`, i === 0 && n === 1 ? 'Ravi Shan' : `${city} Counter`,
        i === 0 && n === 1 ? 'user@retail.test' : `counter${n}@${slug}.test`, 'user', { tenantId: id, storeId })
      PRODUCTS.forEach(([name, category, price, stock], p) => db.products.push({
        id: `${storeId}p${p}`, name, category, price, stock: Math.max(stock - (n - 1) * 3, 0),
        reorderAt: 10, storeId, tenantId: id, updatedAt,
      }))
    }
  })

  CUSTOMERS.forEach(([name, email], i) => person(`t1-c${i + 1}`, name, email, 'customer', { tenantId: 't1' }))

  // A week of sales for the demo tenant, so its chart has a shape.
  ;[9, 12, 7, 14, 11, 16, 5].forEach((qty, i) => {
    const at = ago((6 - i) * DAY)
    const [name, , price] = PRODUCTS[i]
    db.sales.push({
      id: `sale${i}`, tenantId: 't1', storeId: 't1s1', userId: 't1s1-staff', userName: 'Ravi Shan',
      lines: [{ productId: `t1s1p${i}`, name, qty, price }, { productId: 't1s1p7', name: 'Cough Syrup 100ml', qty: 4, price: 110 }],
      total: qty * price + 440, createdAt: at, updatedAt: at,
    })
  })
  db.sales.reverse()

  const log = (id: string, action: AuditLog['action'], actor: string, message: string, ms: number, tenantId?: string) =>
    db.logs.push({ id, action, actor, message, createdAt: ago(ms), updatedAt: ago(ms), tenantId })
  log('l1', 'update', 'Platform Admin', 'Sri Medicals set to Inactive', 25 * 60_000, 't3')
  log('l2', 'create', 'Asha Kumar', 'Store ABC Pharmacy Madurai added', 3 * 3_600_000, 't1')
  log('l3', 'update', 'Ravi Shan', 'ORS Sachet stock changed to 8', 5 * 3_600_000, 't1')
  log('l4', 'create', 'Platform Admin', 'Nila Drug House created', DAY, 't12')
  return db
}
