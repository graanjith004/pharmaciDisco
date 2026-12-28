import { CirclePause, Store as StoreIcon, Users } from 'lucide-react'
import { Route, Routes, useNavigate } from 'react-router'
import { api } from '../../api/api'
import type { AuditLog, Store } from '../../api/types'
import { ResourceTable, STATUS_FILTERS, type Column } from '../../components/ResourceTable'
import { Badge, PageHeader, StatCard, StatusBadge } from '../../components/ui'
import { useListState, useLive } from '../../hooks'
import { LogLine } from '../shared/ActivityList'
import { Name } from '../shared/Name'
import Profile from '../shared/Profile'
import { StoreActions } from '../shared/StoreActions'
import { CreateTenant, TenantTable } from './tenants'

function Dashboard() {
  const { data } = api.useAdminStatsQuery(undefined, useLive())
  const list = useListState(6)
  const navigate = useNavigate()
  return (
    <div className="grid gap-6">
      <PageHeader title="Dashboard" note="Tenants and stores across the platform, updated live."><CreateTenant /></PageHeader>
      <div className="grid grid-cols-3 gap-2.5 sm:gap-5">
        <StatCard label="Tenants" icon={Users} value={data?.tenants} selected={list.status === ''} onClick={() => list.setStatus('')} />
        <StatCard label="Stores" icon={StoreIcon} value={data?.stores} onClick={() => navigate('/admin/stores')} />
        <StatCard label="Inactive" icon={CirclePause} attention value={data?.inactive} selected={list.status === 'Inactive'}
          onClick={() => list.setStatus(list.status === 'Inactive' ? '' : 'Inactive')} />
      </div>
      <TenantTable list={list} />
    </div>
  )
}

function Tenants() {
  return (
    <div className="grid gap-6">
      <PageHeader title="Tenants" note="Every business on the platform."><CreateTenant /></PageHeader>
      <TenantTable list={useListState()} full />
    </div>
  )
}

const storeColumns: Column<Store>[] = [
  { label: 'Store', cell: (s) => <Name main={s.name} sub={s.city} /> },
  { label: 'Tenant', cell: (s) => s.tenantName },
  { label: 'Status', cell: (s) => <StatusBadge status={s.status} /> },
  { label: '', cell: (s) => <StoreActions store={s} /> },
]
function Stores() {
  const list = useListState()
  const query = api.useStoresQuery(list.params, useLive())
  return (
    <div className="grid gap-6">
      <PageHeader title="Stores" note="Every store, across all tenants." />
      <ResourceTable query={query} list={list} columns={storeColumns} filters={STATUS_FILTERS} searchLabel="Search store, city or tenant" empty="No stores yet." />
    </div>
  )
}

const TONE = { login: 'info', create: 'ok', update: 'warn', delete: 'bad', sale: 'ok' } as const
const logColumns: Column<AuditLog>[] = [
  { label: 'Event', cell: (l) => <LogLine log={l} /> },
  { label: 'Type', cell: (l) => <Badge tone={TONE[l.action] ?? 'info'}>{l.action[0].toUpperCase() + l.action.slice(1)}</Badge> },
]
function AuditLogs() {
  const list = useListState(10)
  const query = api.useLogsQuery(list.params, useLive())
  return (
    <div className="grid gap-6">
      <PageHeader title="Audit Logs" note="Who changed what, newest first." />
      <ResourceTable query={query} list={list} columns={logColumns} searchLabel="Search event, person or type" empty="Nothing has happened yet." />
    </div>
  )
}

export default function AdminRoutes() {
  return (
    <Routes>
      <Route index element={<Dashboard />} />
      <Route path="tenants" element={<Tenants />} />
      <Route path="stores" element={<Stores />} />
      <Route path="audit-logs" element={<AuditLogs />} />
      <Route path="profile" element={<Profile />} />
      <Route path="*" element={<Dashboard />} />
    </Routes>
  )
}
