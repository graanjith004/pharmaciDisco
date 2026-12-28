import { fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query'
import { signedOut, type SessionState } from '../store/sessionSlice'

export const API_URL: string | undefined = import.meta.env.VITE_API_URL
export const IS_DEMO = !API_URL

type Query = BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError>

const tokenOf = (state: unknown) => (state as { session: SessionState }).session.token

const http = fetchBaseQuery({
  baseUrl: API_URL,
  timeout: 15_000,
  prepareHeaders: (headers, { getState }) => {
    const token = tokenOf(getState())
    if (token) headers.set('Authorization', `Bearer ${token}`)
    return headers
  },
})

/**
 * The one place requests leave the app. With VITE_API_URL set this is plain HTTP,
 * and the demo backend is dropped from the build.
 */
export const baseQuery: Query = async (args, api, extra) => {
  const token = tokenOf(api.getState())
  const result = import.meta.env.VITE_API_URL
    ? await http(args, api, extra)
    : await (await import('../mock/server')).mockFetch(args, token)

  // The server no longer accepts this session. Ignore replies to an older token.
  if (result.error?.status === 401 && token && token === tokenOf(api.getState())) {
    api.dispatch(signedOut('Your session ended. Please sign in again.'))
  }
  return result
}

export function errorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'status' in error) {
    const { status, data } = error as { status: unknown; data?: { message?: string } }
    if (data?.message) return data.message
    if (status === 'FETCH_ERROR') return "Can't reach the server. Check your connection."
    if (status === 'TIMEOUT_ERROR') return 'The server took too long to reply. Try again.'
  }
  return 'Something went wrong. Try again.'
}
