import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { api } from '../../api/api'
import type { Tenant } from '../../api/types'
import { ConfirmDialog, FormDrawer, type Field } from '../../components/Dialog'
import { ResourceTable, STATUS_FILTERS, type Column } from '../../components/ResourceTable'
import { Button, IconButton, StatusBadge } from '../../components/ui'
import { useLive, useNotify, type ListState } from '../../hooks'
import { Name } from '../shared/Name'

const options = (...values: string[]) => values.map((value) => ({ value, label: value }))
const fields = (t?: Tenant): Field[] => [
  { name: 'business', label: 'Business name', value: t?.business, placeholder: 'MedPlus Care' },
  { name: 'region', label: 'Region', type: 'select', value: t?.region, options: options('North Zone', 'Central Hub', 'South Zone', 'Metro East') },
]
const createFields: Field[] = [
  ...fields(),
  { name: 'ownerEmail', label: 'Owner email', type: 'email', placeholder: 'owner@medplus.com', hint: 'The owner signs in with this email.' },
  { name: 'stores', label: 'Number of stores', type: 'number', value: 1, min: 1, max: 99 },
  { name: 'status', label: 'Status', type: 'select', options: options('Active', 'Inactive') },
]

export function CreateTenant() {
  const [open, setOpen] = useState(false)
  const [create] = api.useCreateTenantMutation()
  const notify = useNotify()
  return (
    <>
      <Button icon={Plus} onClick={() => setOpen(true)}>Create Tenant</Button>
      {open && <FormDrawer title="Create tenant" submitLabel="Create tenant" fields={createFields} onClose={() => setOpen(false)}
        onSubmit={async (v) => { await create(v).unwrap(); notify(Promise.resolve(), `${v.business} created`) }} />}
    </>
  )
}

function TenantActions({ tenant: t }: { tenant: Tenant }) {
  const [open, setOpen] = useState<'edit' | 'confirm' | null>(null)
  const [update] = api.useUpdateTenantMutation()
  const notify = useNotify()
  const close = () => setOpen(null)
  const setStatus = (status: Tenant['status']) =>
    notify(update({ id: t.id, status }).unwrap(), `${t.business} is now ${status}`)
  return (
    <span className="flex items-center justify-end gap-1">
      <IconButton icon={Pencil} label={`Edit ${t.business}`} onClick={() => setOpen('edit')} />
      <Button size="sm" variant="secondary" onClick={() => t.status === 'Active' ? setOpen('confirm') : setStatus('Active')}>
        {t.status === 'Active' ? 'Deactivate' : 'Activate'}
      </Button>
      {open === 'edit' && <FormDrawer title="Edit tenant" submitLabel="Save tenant" fields={fields(t)} onClose={close}
        onSubmit={(v) => update({ id: t.id, ...v }).unwrap()} />}
      {open === 'confirm' && <ConfirmDialog title={`Deactivate ${t.business}?`} confirmLabel="Deactivate" onClose={close}
        note="The owner and all their staff are signed out and can't sign in until you activate it again."
        onConfirm={() => setStatus('Inactive')} />}
    </span>
  )
}

const columns: Column<Tenant>[] = [
  { label: 'Business', cell: (t) => <Name main={t.business} sub={t.region} /> },
  { label: 'Stores', cell: (t) => <span className="font-mono">{t.stores}</span> },
  { label: 'Status', cell: (t) => <StatusBadge status={t.status} /> },
  { label: '', cell: (t) => <TenantActions tenant={t} /> },
]
const fullColumns: Column<Tenant>[] = [
  columns[0],
  { label: 'Owner', cell: (t) => <span className="min-w-0 break-all text-muted">{t.ownerEmail}</span> },
  ...columns.slice(1),
]

export function TenantTable({ list, full }: { list: ListState; full?: boolean }) {
  const query = api.useTenantsQuery(list.params, useLive())
  return <ResourceTable query={query} list={list} columns={full ? fullColumns : columns} filters={STATUS_FILTERS}
    searchLabel="Search business or region" empty="No tenants yet. Create the first one." />
}
