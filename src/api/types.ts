/** `user` is counter staff. `customer` shops online in the MediCart store. */
export type Role = 'admin' | 'tenant' | 'user' | 'customer'
export type Status = 'Active' | 'Inactive'

export interface Entity {
  id: string
  /** ISO timestamp. The table flashes a row when this changes. */
  updatedAt: string
}

export interface User extends Entity {
  name: string
  email: string
  role: Role
  status: Status
  tenantId?: string
  tenantName?: string
  storeId?: string
  storeName?: string
}

export interface Tenant extends Entity {
  business: string
  region: string
  ownerEmail: string
  stores: number
  status: Status
}

export interface Store extends Entity {
  name: string
  city: string
  tenantId: string
  tenantName: string
  status: Status
}

export interface Product extends Entity {
  name: string
  category: string
  price: number
  stock: number
  reorderAt: number
  storeId: string
  storeName: string
}

export interface SaleLine {
  productId: string
  name: string
  qty: number
  price: number
}

export interface Sale extends Entity {
  lines: SaleLine[]
  total: number
  userName: string
  createdAt: string
}

export type LogAction = 'login' | 'create' | 'update' | 'delete' | 'sale'

export interface AuditLog extends Entity {
  action: LogAction
  message: string
  actor: string
  createdAt: string
}

export interface AdminStats {
  tenants: number
  stores: number
  inactive: number
}

export interface TenantStats {
  stores: number
  staff: number
  customers: number
  lowStock: number
  revenueToday: number
  week: { date: string; total: number }[]
}

export interface StaffStats {
  salesToday: number
  revenueToday: number
  lowStock: number
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export interface ListParams {
  search?: string
  status?: string
  page?: number
  pageSize?: number
}

export interface Session {
  token: string
  user: User
}

export interface ApiErrorBody {
  message: string
}
