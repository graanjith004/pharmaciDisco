import { useState } from 'react'
import { Route, Routes } from 'react-router'
import { api } from '../../api/api'
import type { Product, Sale } from '../../api/types'
import { FormDrawer } from '../../components/Dialog'
import { money, when } from '../../components/format'
import { ResourceTable, type Column } from '../../components/ResourceTable'
import { Button, PageHeader } from '../../components/ui'
import { useListState, useLive } from '../../hooks'
import { Name } from '../shared/Name'
import Profile from '../shared/Profile'
import { StockCell, STOCK_FILTERS } from '../shared/stock'
import { Sell } from './Sell'

function UpdateStock({ product: p }: { product: Product }) {
  const [open, setOpen] = useState(false)
  const [update] = api.useUpdateProductMutation()
  return (
    <span className="flex justify-end">
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)} aria-label={`Update stock of ${p.name}`}>Update stock</Button>
      {open && <FormDrawer title={p.name} submitLabel="Save stock" onClose={() => setOpen(false)}
        fields={[{ name: 'stock', label: 'Counted in stock', type: 'number', min: 0, value: p.stock, hint: 'Enter the number on the shelf now.' }]}
        onSubmit={(v) => update({ id: p.id, stock: Number(v.stock) }).unwrap()} />}
    </span>
  )
}
const stockColumns: Column<Product>[] = [
  { label: 'Product', cell: (p) => <Name main={p.name} sub={p.category} /> },
  { label: 'Price', cell: (p) => money(p.price) },
  { label: 'Stock', cell: (p) => <StockCell product={p} /> },
  { label: '', cell: (p) => <UpdateStock product={p} /> },
]
function Stock() {
  const list = useListState()
  const query = api.useProductsQuery(list.params, useLive())
  return (
    <div className="grid gap-6">
      <PageHeader title="Stock" note="What's on the shelf in your store." />
      <ResourceTable query={query} list={list} columns={stockColumns} filters={STOCK_FILTERS} searchLabel="Search products" empty="No products in this store yet." />
    </div>
  )
}

const saleColumns: Column<Sale>[] = [
  { label: 'Items', cell: (s) => <Name main={s.lines.map((l) => `${l.qty} × ${l.name}`).join(', ')} sub={when(s.createdAt)} /> },
  { label: 'Total', className: 'sm:text-right', cell: (s) => <span className="font-semibold">{money(s.total)}</span> },
]
function Sales() {
  const list = useListState()
  const query = api.useSalesQuery(list.params, useLive())
  return (
    <div className="grid gap-6">
      <PageHeader title="My Sales" note="Sales you completed, newest first." />
      <ResourceTable query={query} list={list} columns={saleColumns} searchLabel="Search by product" empty="No sales yet. Your first one will show here." />
    </div>
  )
}

export default function StaffRoutes() {
  return (
    <Routes>
      <Route index element={<Sell />} />
      <Route path="stock" element={<Stock />} />
      <Route path="sales" element={<Sales />} />
      <Route path="profile" element={<Profile />} />
      <Route path="*" element={<Sell />} />
    </Routes>
  )
}
