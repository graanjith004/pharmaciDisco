import { IndianRupee, Package, Pencil, Plus, Store as StoreIcon, Trash2, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Route, Routes, useNavigate } from 'react-router'
import { api } from '../../api/api'
import type { Product, Store, User } from '../../api/types'
import { BarChart } from '../../components/BarChart'
import { ConfirmDialog, FormDrawer, type Field } from '../../components/Dialog'
import { day, money } from '../../components/format'
import { ResourceTable, STATUS_FILTERS, type Column } from '../../components/ResourceTable'
import { Button, Card, IconButton, Loading, PageHeader, StatCard, StatusBadge } from '../../components/ui'
import { useListState, useLive, useNotify } from '../../hooks'
import { useAppSelector } from '../../store'
import { ActivityList } from '../shared/ActivityList'
import { Name } from '../shared/Name'
import Profile from '../shared/Profile'
import { StockCell, STOCK_FILTERS } from '../shared/stock'
import { storeFields, StoreActions } from '../shared/StoreActions'

function Overview() {
  const live = useLive()
  const { data } = api.useTenantStatsQuery(undefined, live)
  const { data: logs } = api.useLogsQuery({ page: 1, pageSize: 5 }, live)
  const business = useAppSelector((s) => s.session.user?.tenantName)
  const navigate = useNavigate()
  const week = useMemo(() => data?.week.map((d) => ({ label: day(d.date), value: d.total })), [data?.week])
  return (
    <div className="grid gap-6">
      <PageHeader title={business || 'Overview'} note="Your stores today, updated live." />
      <div className="grid grid-cols-2 gap-2.5 sm:gap-5 lg:grid-cols-4">
        <StatCard label="Sales today" icon={IndianRupee} value={data && money(data.revenueToday)} />
        <StatCard label="Stores" icon={StoreIcon} value={data?.stores} onClick={() => navigate('/tenant/stores')} />
        <StatCard label="Active staff" icon={Users} value={data?.staff} onClick={() => navigate('/tenant/staff')} />
        <StatCard label="Low stock" icon={Package} attention value={data?.lowStock} onClick={() => navigate('/tenant/products')} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {week ? <BarChart title="Sales, last 7 days" data={week} format={money} /> : <Card><Loading /></Card>}
        <Card className="p-5">
          <h2 className="mb-5 text-lg">Recent activity</h2>
          {logs ? <ActivityList logs={logs.items} /> : <Loading />}
        </Card>
      </div>
    </div>
  )
}

/** Active stores as select options, for the staff and product forms. */
function useStoreOptions() {
  const { data } = api.useStoresQuery({ page: 1, pageSize: 100, status: 'Active' })
  return useMemo(() => data?.items.map((s) => ({ value: s.id, label: s.name })) ?? [], [data])
}

function CreateButton({ label, fields, onCreate }: {
  label: string; fields: Field[]; onCreate: (v: Record<string, string | number>) => Promise<unknown>
}) {
  const [open, setOpen] = useState(false)
  const notify = useNotify()
  return (
    <>
      <Button icon={Plus} onClick={() => setOpen(true)}>{label}</Button>
      {open && <FormDrawer title={label} submitLabel={label} fields={fields} onClose={() => setOpen(false)}
        onSubmit={async (v) => { await onCreate(v); notify(Promise.resolve(), `${v.name} added`) }} />}
    </>
  )
}

const storeColumns: Column<Store>[] = [
  { label: 'Store', cell: (s) => <Name main={s.name} sub={s.city} /> },
  { label: 'Status', cell: (s) => <StatusBadge status={s.status} /> },
  { label: '', cell: (s) => <StoreActions store={s} canEdit /> },
]
function Stores() {
  const list = useListState()
  const query = api.useStoresQuery(list.params, useLive())
  const [create] = api.useCreateStoreMutation()
  return (
    <div className="grid gap-6">
      <PageHeader title="Stores" note="An inactive store can't make sales.">
        <CreateButton label="Add store" fields={storeFields()} onCreate={(v) => create(v).unwrap()} />
      </PageHeader>
      <ResourceTable query={query} list={list} columns={storeColumns} filters={STATUS_FILTERS} searchLabel="Search store or city" empty="No stores yet. Add your first one." />
    </div>
  )
}

function StaffActions({ person }: { person: User }) {
  const [update, { isLoading }] = api.useUpdateStaffMutation()
  const [editing, setEditing] = useState(false)
  const notify = useNotify()
  const next = person.status === 'Active' ? 'Inactive' : 'Active'
  return (
    <span className="flex items-center justify-end gap-1">
      <IconButton icon={Pencil} label={`Edit ${person.name}`} onClick={() => setEditing(true)} />
      <Button size="sm" variant="secondary" busy={isLoading}
        onClick={() => notify(update({ id: person.id, status: next }).unwrap(), `${person.name} is now ${next}`)}>
        {person.status === 'Active' ? 'Deactivate' : 'Activate'}
      </Button>
      {editing && <EditStaff person={person} onClose={() => setEditing(false)} />}
    </span>
  )
}
function EditStaff({ person, onClose }: { person: User; onClose: () => void }) {
  const [update] = api.useUpdateStaffMutation()
  const stores = useStoreOptions()
  // Keep their current store choosable even if it has been deactivated.
  const options = stores.some((s) => s.value === person.storeId) ? stores : [{ value: person.storeId!, label: person.storeName! }, ...stores]
  return <FormDrawer title="Edit staff" submitLabel="Save staff" onClose={onClose}
    fields={[{ name: 'name', label: 'Name', value: person.name }, { name: 'storeId', label: 'Store', type: 'select', value: person.storeId, options }]}
    onSubmit={(v) => update({ id: person.id, ...v }).unwrap()} />
}
const staffColumns: Column<User>[] = [
  { label: 'Name', cell: (u) => <Name main={u.name} sub={u.email} /> },
  { label: 'Store', cell: (u) => u.storeName },
  { label: 'Status', cell: (u) => <StatusBadge status={u.status} /> },
  { label: '', cell: (u) => <StaffActions person={u} /> },
]
function Staff() {
  const list = useListState()
  const query = api.useStaffQuery(list.params, useLive())
  const [create] = api.useCreateStaffMutation()
  const options = useStoreOptions()
  return (
    <div className="grid gap-6">
      <PageHeader title="Staff" note="Each person signs in to one store.">
        <CreateButton label="Add staff" onCreate={(v) => create(v).unwrap()} fields={[
          { name: 'name', label: 'Name', placeholder: 'Priya R' },
          { name: 'email', label: 'Email', type: 'email', hint: 'They sign in with this email.' },
          { name: 'storeId', label: 'Store', type: 'select', options },
        ]} />
      </PageHeader>
      <ResourceTable query={query} list={list} columns={staffColumns} filters={STATUS_FILTERS} searchLabel="Search name, email or store" empty="No staff yet. Add your first person." />
    </div>
  )
}

/** Online customers sign in to the MediCart store. Created like staff, but with no store. */
function CustomerActions({ person }: { person: User }) {
  const [update, { isLoading }] = api.useUpdateCustomerMutation()
  const [editing, setEditing] = useState(false)
  const notify = useNotify()
  const next = person.status === 'Active' ? 'Inactive' : 'Active'
  return (
    <span className="flex items-center justify-end gap-1">
      <IconButton icon={Pencil} label={`Edit ${person.name}`} onClick={() => setEditing(true)} />
      <Button size="sm" variant="secondary" busy={isLoading}
        onClick={() => notify(update({ id: person.id, status: next }).unwrap(), `${person.name} is now ${next}`)}>
        {person.status === 'Active' ? 'Deactivate' : 'Activate'}
      </Button>
      {editing && <FormDrawer title="Edit customer" submitLabel="Save customer" onClose={() => setEditing(false)}
        fields={[{ name: 'name', label: 'Name', value: person.name }]}
        onSubmit={(v) => update({ id: person.id, ...v }).unwrap()} />}
    </span>
  )
}
const customerColumns: Column<User>[] = [
  { label: 'Name', cell: (u) => <Name main={u.name} sub={u.email} /> },
  { label: 'Status', cell: (u) => <StatusBadge status={u.status} /> },
  { label: '', cell: (u) => <CustomerActions person={u} /> },
]
function Customers() {
  const list = useListState()
  const query = api.useCustomersQuery(list.params, useLive())
  const [create] = api.useCreateCustomerMutation()
  return (
    <div className="grid gap-6">
      <PageHeader title="Customers" note="People who shop online in your MediCart store.">
        <CreateButton label="Add customer" onCreate={(v) => create(v).unwrap()} fields={[
          { name: 'name', label: 'Name', placeholder: 'Meena Raj' },
          { name: 'email', label: 'Email', type: 'email', hint: 'They sign in to the store with this email.' },
        ]} />
      </PageHeader>
      <ResourceTable query={query} list={list} columns={customerColumns} filters={STATUS_FILTERS} searchLabel="Search name or email" empty="No customers yet. Add your first one." />
    </div>
  )
}

const productFields = (p?: Product): Field[] => [
  { name: 'name', label: 'Product name', value: p?.name, placeholder: 'Paracetamol 500mg' },
  { name: 'category', label: 'Category', value: p?.category, placeholder: 'Pain relief' },
  { name: 'price', label: 'Price (₹)', type: 'number', value: p?.price, min: 0, step: 'any' },
  { name: 'stock', label: 'In stock', type: 'number', value: p?.stock ?? 0, min: 0 },
  { name: 'reorderAt', label: 'Reorder level', type: 'number', value: p?.reorderAt ?? 10, min: 0, hint: 'Shown as low stock at or below this number.' },
]
function ProductActions({ product: p }: { product: Product }) {
  const [open, setOpen] = useState<'edit' | 'delete' | null>(null)
  const [update] = api.useUpdateProductMutation()
  const [remove] = api.useDeleteProductMutation()
  const notify = useNotify()
  const close = () => setOpen(null)
  return (
    <span className="flex items-center justify-end gap-1">
      <IconButton icon={Pencil} label={`Edit ${p.name}`} onClick={() => setOpen('edit')} />
      <IconButton icon={Trash2} label={`Delete ${p.name}`} className="hover:text-bad" onClick={() => setOpen('delete')} />
      {open === 'edit' && <FormDrawer title="Edit product" submitLabel="Save product" fields={productFields(p)} onClose={close}
        onSubmit={(v) => {
          // Send stock only if it was edited, so a sale made meanwhile isn't overwritten.
          const { stock, ...rest } = v
          return update({ id: p.id, ...rest, ...(stock === p.stock ? {} : { stock: Number(stock) }) }).unwrap()
        }} />}
      {open === 'delete' && <ConfirmDialog title={`Delete ${p.name}?`} confirmLabel="Delete" onClose={close}
        note={`It will be removed from ${p.storeName}. Past sales are kept.`}
        onConfirm={() => notify(remove(p.id).unwrap(), `${p.name} deleted`)} />}
    </span>
  )
}
const productColumns: Column<Product>[] = [
  { label: 'Product', cell: (p) => <Name main={p.name} sub={p.category} /> },
  { label: 'Store', cell: (p) => p.storeName },
  { label: 'Price', cell: (p) => money(p.price) },
  { label: 'Stock', cell: (p) => <StockCell product={p} /> },
  { label: '', cell: (p) => <ProductActions product={p} /> },
]
function Products() {
  const list = useListState()
  const query = api.useProductsQuery(list.params, useLive())
  const [create] = api.useCreateProductMutation()
  const options = useStoreOptions()
  return (
    <div className="grid gap-6">
      <PageHeader title="Products" note="Prices and stock in every store.">
        <CreateButton label="Add product" onCreate={(v) => create(v).unwrap()}
          fields={[...productFields(), { name: 'storeId', label: 'Store', type: 'select', options }]} />
      </PageHeader>
      <ResourceTable query={query} list={list} columns={productColumns} filters={STOCK_FILTERS} searchLabel="Search product or store" empty="No products yet. Add your first one." />
    </div>
  )
}

export default function TenantRoutes() {
  return (
    <Routes>
      <Route index element={<Overview />} />
      <Route path="stores" element={<Stores />} />
      <Route path="staff" element={<Staff />} />
      <Route path="customers" element={<Customers />} />
      <Route path="products" element={<Products />} />
      <Route path="profile" element={<Profile />} />
      <Route path="*" element={<Overview />} />
    </Routes>
  )
}
