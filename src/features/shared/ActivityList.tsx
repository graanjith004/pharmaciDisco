import { LogIn, Pencil, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { memo } from 'react'
import type { AuditLog, LogAction } from '../../api/types'
import { when } from '../../components/format'

const ICONS = { login: LogIn, create: Plus, update: Pencil, delete: Trash2, sale: ShoppingCart } satisfies Record<LogAction, unknown>

export const LogLine = memo(function LogLine({ log }: { log: AuditLog }) {
  const Icon = ICONS[log.action] ?? Pencil
  return (
    <span className="flex items-center gap-3 text-left">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-tint text-on-tint"><Icon size={16} aria-hidden /></span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold break-words">{log.message}</span>
        <span className="text-[13px] text-muted">{log.actor}, {when(log.createdAt)}</span>
      </span>
    </span>
  )
})

export const ActivityList = ({ logs }: { logs: AuditLog[] }) => (
  <ul className="grid gap-4">{logs.map((l) => <li key={l.id} className="animate-rise"><LogLine log={l} /></li>)}</ul>
)
