import { createApi } from '@reduxjs/toolkit/query/react'
import { baseQuery } from './baseQuery'
import type {
  AdminStats, AuditLog, ListParams, Page, Product, Sale, Session, StaffStats, Store, Tenant, TenantStats, User,
} from './types'

type Patch<T> = Partial<T> & { id: string }

/** Drop empty filters so equal lists share one cache entry. */
const list = (url: string) => (params: ListParams) => ({
  url,
  params: Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined)),
})
const create = (url: string) => (body: object) => ({ url, method: 'POST', body })
const update = (url: string) => ({ id, ...body }: { id: string }) => ({ url: `${url}/${id}`, method: 'PATCH', body })

export const api = createApi({
  baseQuery,
  tagTypes: ['Tenant', 'Store', 'Staff', 'Customer', 'Product', 'Sale', 'Log', 'Stats'],
  endpoints: (b) => ({
    login: b.mutation<Session, { email: string; password: string }>({ query: create('/auth/login') }),
    updateMe: b.mutation<User, { name: string }>({
      query: (body) => ({ url: '/me', method: 'PATCH', body }),
      invalidatesTags: ['Staff', 'Log'],
    }),

    adminStats: b.query<AdminStats, void>({ query: () => '/admin/stats', providesTags: ['Stats'] }),
    tenantStats: b.query<TenantStats, void>({ query: () => '/tenant/stats', providesTags: ['Stats'] }),
    staffStats: b.query<StaffStats, void>({ query: () => '/user/stats', providesTags: ['Stats'] }),

    tenants: b.query<Page<Tenant>, ListParams>({ query: list('/tenants'), providesTags: ['Tenant'] }),
    createTenant: b.mutation<Tenant, object>({
      query: create('/tenants'),
      invalidatesTags: ['Tenant', 'Store', 'Stats', 'Log'],
    }),
    updateTenant: b.mutation<Tenant, Patch<Tenant>>({
      query: update('/tenants'),
      invalidatesTags: ['Tenant', 'Store', 'Stats', 'Log'],
      // Optimistic: every cached tenant list shows the change now, and rolls back if the API refuses.
      async onQueryStarted({ id, ...patch }, { dispatch, getState, queryFulfilled }) {
        const undo = api.util.selectInvalidatedBy(getState(), ['Tenant'])
          .filter((q) => q.endpointName === 'tenants')
          .map((q) => dispatch(api.util.updateQueryData('tenants', q.originalArgs, (draft) => {
            const row = draft.items.find((t) => t.id === id)
            if (row) Object.assign(row, patch)
          })))
        queryFulfilled.catch(() => undo.forEach((u) => u.undo()))
      },
    }),

    stores: b.query<Page<Store>, ListParams>({ query: list('/stores'), providesTags: ['Store'] }),
    createStore: b.mutation<Store, object>({
      query: create('/stores'), invalidatesTags: ['Store', 'Tenant', 'Stats', 'Log'],
    }),
    updateStore: b.mutation<Store, Patch<Store>>({
      query: update('/stores'), invalidatesTags: ['Store', 'Staff', 'Product', 'Log'],
    }),

    staff: b.query<Page<User>, ListParams>({ query: list('/users'), providesTags: ['Staff'] }),
    createStaff: b.mutation<User, object>({
      query: create('/users'), invalidatesTags: ['Staff', 'Stats', 'Log'],
    }),
    updateStaff: b.mutation<User, Patch<User>>({
      query: update('/users'), invalidatesTags: ['Staff', 'Stats', 'Log'],
    }),

    customers: b.query<Page<User>, ListParams>({ query: list('/customers'), providesTags: ['Customer'] }),
    createCustomer: b.mutation<User, object>({
      query: create('/customers'), invalidatesTags: ['Customer', 'Stats', 'Log'],
    }),
    updateCustomer: b.mutation<User, Patch<User>>({
      query: update('/customers'), invalidatesTags: ['Customer', 'Stats', 'Log'],
    }),

    products: b.query<Page<Product>, ListParams>({ query: list('/products'), providesTags: ['Product'] }),
    createProduct: b.mutation<Product, object>({
      query: create('/products'), invalidatesTags: ['Product', 'Stats', 'Log'],
    }),
    updateProduct: b.mutation<Product, Patch<Product>>({
      query: update('/products'), invalidatesTags: ['Product', 'Stats', 'Log'],
    }),
    deleteProduct: b.mutation<null, string>({
      query: (id) => ({ url: `/products/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Product', 'Stats', 'Log'],
    }),

    sales: b.query<Page<Sale>, ListParams>({ query: list('/sales'), providesTags: ['Sale'] }),
    createSale: b.mutation<Sale, { lines: { productId: string; qty: number }[] }>({
      query: create('/sales'), invalidatesTags: ['Sale', 'Product', 'Stats', 'Log'],
    }),

    logs: b.query<Page<AuditLog>, ListParams>({ query: list('/audit-logs'), providesTags: ['Log'] }),
  }),
})
