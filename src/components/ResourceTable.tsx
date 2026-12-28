import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { memo, useEffect, useRef, type ReactNode } from 'react'
import { errorMessage } from '../api/baseQuery'
import type { Entity, Page } from '../api/types'
import { useSlashFocus, type ListState } from '../hooks'
import { Button, Card, FilterTabs, IconButton, Loading, Message } from './ui'

/** Define columns outside the component: a stable array lets unchanged rows skip rendering. */
export interface Column<T> {
  label: string
  cell: (row: T) => ReactNode
  className?: string
}

function RowView<T extends Entity>({ row, columns }: { row: T; columns: Column<T>[] }) {
  const ref = useRef<HTMLTableRowElement>(null)
  const seen = useRef(row.updatedAt)
  useEffect(() => {
    if (seen.current === row.updatedAt) return
    seen.current = row.updatedAt
    const tint = getComputedStyle(ref.current!).getPropertyValue('--tint')
    ref.current!.animate([{ backgroundColor: tint }, { backgroundColor: tint, offset: 0.4 }, { backgroundColor: 'transparent' }], 2200)
  }, [row.updatedAt])
  return (
    <tr ref={ref} className="border-t border-line first:border-t-0 hover:bg-sunken/60">
      {columns.map((c) => (
        <td key={c.label} data-label={c.label} className={`px-5 py-3 text-sm ${c.className ?? ''}`}>{c.cell(row)}</td>
      ))}
    </tr>
  )
}
const Row = memo(RowView) as typeof RowView

function TableView<T extends Entity>({ rows, columns }: { rows: T[]; columns: Column<T>[] }) {
  return (
    <table className="data-table w-full text-left">
      <thead className="border-b border-line bg-sunken">
        <tr>
          {columns.map((c) => (
            <th key={c.label} scope="col" className={`px-5 py-3 text-[13px] font-semibold text-muted ${c.className ?? ''}`}>
              {c.label || <span className="sr-only">Actions</span>}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{rows.map((r) => <Row key={r.id} row={r} columns={columns} />)}</tbody>
    </table>
  )
}
const Table = memo(TableView) as typeof TableView

interface Props<T> {
  /** The result of any list query hook. */
  query: { data?: Page<T>; currentData?: Page<T>; error?: unknown; refetch: () => unknown }
  list: ListState
  columns: Column<T>[]
  searchLabel: string
  filters?: { value: string; label: string }[]
  empty: string
}
export const STATUS_FILTERS = ['', 'Active', 'Inactive'].map((value) => ({ value, label: value || 'All' }))

/** Search, filters, live table, paging, and the loading, empty and error states for any list endpoint. */
export function ResourceTable<T extends Entity>({ query, list, columns, searchLabel, filters, empty }: Props<T>) {
  const searchRef = useSlashFocus()
  const { data, currentData, error, refetch } = query
  const pages = data ? Math.max(Math.ceil(data.total / data.pageSize), 1) : 1
  const { page, setPage } = list
  useEffect(() => { if (currentData && page > pages) setPage(pages) }, [currentData, page, pages, setPage])

  let body: ReactNode
  if (error && !data) body = (
    <Message title="This list didn't load" note={errorMessage(error)}>
      <Button variant="secondary" onClick={() => refetch()}>Try again</Button>
    </Message>
  )
  else if (!data) body = <Loading />
  else if (!data.items.length) body = list.search || list.status
    ? (
      <Message title="Nothing matches" note="Try a different search or filter.">
        <Button variant="secondary" onClick={() => { list.setSearch(''); list.setStatus('') }}>Clear search and filter</Button>
      </Message>
    )
    : <Message title={empty} />
  else body = <Table rows={data.items} columns={columns} />

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-3 sm:px-5">
        <label className="relative min-w-48 flex-1 sm:max-w-xs">
          <span className="sr-only">{searchLabel}</span>
          <Search size={17} aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input ref={searchRef} type="search" value={list.search} onChange={(e) => list.setSearch(e.target.value)} placeholder={searchLabel}
            className="min-h-11 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-base placeholder:text-muted focus:outline-2 focus:-outline-offset-1 focus:outline-primary sm:text-sm" />
        </label>
        {filters && <FilterTabs value={list.status} onChange={list.setStatus} options={filters} />}
      </div>
      <div className={`transition-opacity ${data && !currentData ? 'opacity-50' : ''}`}>{body}</div>
      {data && data.total > data.pageSize && (
        <nav aria-label="Pages" className="flex items-center justify-between border-t border-line py-2 pr-2 pl-5 text-[13px] text-muted">
          <span>Page {data.page} of {pages}, {data.total} in total</span>
          <span className="flex">
            <IconButton icon={ChevronLeft} label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)} />
            <IconButton icon={ChevronRight} label="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)} />
          </span>
        </nav>
      )}
    </Card>
  )
}
