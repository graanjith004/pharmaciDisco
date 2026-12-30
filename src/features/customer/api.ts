// Every customer-store request. A second RTK Query api, so its cache and its
// demo backend stay apart from the back office's.
import { createApi, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react'
import { baseQuery as backOffice } from '../../api/baseQuery'
import type { SessionState } from '../../store/sessionSlice'
import type {
  Availability, Order, OrderLine, Prescription, ProductPage, ProductQuery, ShopCategory, ShopProduct, ShopProfile, Suggestion,
} from './types'

export const PAGE_SIZE = 12

/** Real API: the same HTTP path as the back office (token, 401 sign-out). Demo: the store's own mock. */
const shopQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extra) => {
  if (import.meta.env.VITE_API_URL) return backOffice(args, api, extra)
  const token = (api.getState() as { session: SessionState }).session.token
  return (await import('./mock')).shopMockFetch(args, token)
}

export const shopApi = createApi({
  reducerPath: 'shopApi',
  baseQuery: shopQuery,
  tagTypes: ['Profile'],
  keepUnusedDataFor: 120, // seconds: going Back to a list is instant
  endpoints: (b) => ({
    categories: b.query<ShopCategory[], void>({ query: () => '/shop/categories', keepUnusedDataFor: 3600 }),

    // Infinite list: the next 12 load as the customer scrolls.
    products: b.infiniteQuery<ProductPage, ProductQuery, number>({
      infiniteQueryOptions: {
        initialPageParam: 1,
        getNextPageParam: (last, _all, lastParam) => (last.hasMore ? lastParam + 1 : undefined),
      },
      query: ({ queryArg, pageParam }) => ({ url: '/shop/products', params: { ...queryArg, page: pageParam, limit: PAGE_SIZE } }),
    }),

    // Search as you type, cached per term so backspacing is instant.
    suggest: b.query<Suggestion[], string>({
      query: (q) => ({ url: '/shop/products/suggest', params: { q, limit: 6 } }),
      keepUnusedDataFor: 300,
    }),

    product: b.query<ShopProduct, string>({ query: (id) => `/shop/products/${id}` }),

    // A mutation, not a query: the stock answer must always be fresh.
    checkAvailability: b.mutation<Availability, { productId: string; qty: number; pincode: string }>({
      query: (body) => ({ url: '/shop/availability', method: 'POST', body }),
    }),

    uploadPrescription: b.mutation<Prescription, File>({
      query: (file) => {
        const form = new FormData()
        form.append('file', file)
        return { url: '/shop/prescriptions', method: 'POST', body: form }
      },
    }),

    profile: b.query<ShopProfile | null, void>({ query: () => '/shop/profile', providesTags: ['Profile'] }),
    saveProfile: b.mutation<ShopProfile, FormData>({
      query: (form) => ({ url: '/shop/profile', method: 'PUT', body: form }),
      invalidatesTags: ['Profile'],
    }),

    placeOrder: b.mutation<Order, { items: OrderLine[]; pincode: string; prescriptionIds: string[] }>({
      query: (body) => ({ url: '/shop/orders', method: 'POST', body }),
    }),
  }),
})
