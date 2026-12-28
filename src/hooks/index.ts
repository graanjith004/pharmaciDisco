import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { errorMessage } from '../api/baseQuery'
import { useAppDispatch, useAppSelector } from '../store'
import { toastAdded } from '../store/uiSlice'

const POLL_MS = 5000

/** Query options for live screens: poll while Live is on and the tab is in view. */
export function useLive() {
  const live = useAppSelector((s) => s.ui.live)
  return useMemo(() => ({
    pollingInterval: live ? POLL_MS : 0,
    skipPollingIfUnfocused: true,
    refetchOnFocus: live,
    refetchOnReconnect: true,
    refetchOnMountOrArgChange: true,
  }), [live])
}

export function useDebounced<T>(value: T, ms = 250) {
  const [debounced, set] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => set(value), ms)
    return () => clearTimeout(timer)
  }, [value, ms])
  return debounced
}

/** Search, filter and page state for one list, plus the matching request params. */
export function useListState(pageSize = 8) {
  const [search, setSearchRaw] = useState('')
  const [status, setStatusRaw] = useState('')
  const [page, setPage] = useState(1)
  const debounced = useDebounced(search)
  const setSearch = useCallback((v: string) => { setSearchRaw(v); setPage(1) }, [])
  const setStatus = useCallback((v: string) => { setStatusRaw(v); setPage(1) }, [])
  const params = useMemo(() => ({ search: debounced, status, page, pageSize }), [debounced, status, page, pageSize])
  return { search, setSearch, status, setStatus, page, setPage, params }
}
export type ListState = ReturnType<typeof useListState>

/** Run a mutation and tell the person how it went. Resolves to true on success. */
export function useNotify() {
  const dispatch = useAppDispatch()
  return useCallback(async (work: Promise<unknown>, success: string) => {
    try {
      await work
      dispatch(toastAdded(success))
      return true
    } catch (e) {
      dispatch(toastAdded(errorMessage(e), 'error'))
      return false
    }
  }, [dispatch])
}

/** Press "/" anywhere outside a field to jump to search. */
export function useSlashFocus() {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || (e.target as HTMLElement).closest('input, select, textarea, dialog')) return
      e.preventDefault()
      ref.current?.focus()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])
  return ref
}
