import { ChartColumn, CircleUserRound, Contact, LayoutDashboard, Package, Receipt, ScrollText, ShoppingBag, ShoppingCart, Store, Users, type LucideIcon } from 'lucide-react'
import type { Role } from '../api/types'

export interface NavItem { path: string; label: string; icon: LucideIcon }

/** The menu for each role. The first item is where that role lands after signing in. */
export const NAV: Record<Role, NavItem[]> = {
  admin: [
    { path: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/admin/tenants', label: 'Tenants', icon: Users },
    { path: '/admin/stores', label: 'Stores', icon: Store },
    { path: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText },
    { path: '/admin/profile', label: 'My Profile', icon: CircleUserRound },
  ],
  tenant: [
    { path: '/tenant', label: 'Overview', icon: ChartColumn },
    { path: '/tenant/stores', label: 'Stores', icon: Store },
    { path: '/tenant/staff', label: 'Staff', icon: Users },
    { path: '/tenant/customers', label: 'Customers', icon: Contact },
    { path: '/tenant/products', label: 'Products', icon: Package },
    { path: '/tenant/profile', label: 'My Profile', icon: CircleUserRound },
  ],
  user: [
    { path: '/user', label: 'Sell', icon: ShoppingCart },
    { path: '/user/stock', label: 'Stock', icon: Package },
    { path: '/user/sales', label: 'My Sales', icon: Receipt },
    { path: '/user/profile', label: 'My Profile', icon: CircleUserRound },
  ],
  // The customer area has its own store layout (features/customer); these power its links.
  customer: [
    { path: '/customer', label: 'Shop', icon: ShoppingBag },
    { path: '/customer/cart', label: 'Cart', icon: ShoppingCart },
    { path: '/customer/profile', label: 'My Profile', icon: CircleUserRound },
  ],
}
export const ROLE_LABEL: Record<Role, string> = { admin: 'Admin', tenant: 'Tenant', user: 'Staff', customer: 'Customer' }
export const homeOf = (role: Role) => NAV[role][0].path
