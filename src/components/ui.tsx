import type { LucideIcon } from 'lucide-react'
import { memo, type ComponentProps, type ReactNode } from 'react'

const VARIANTS = {
  primary: 'bg-primary text-on-primary hover:opacity-90',
  secondary: 'bg-card text-ink border border-line hover:bg-sunken',
  ghost: 'text-muted hover:bg-sunken hover:text-ink',
  danger: 'bg-bad text-card hover:opacity-90',
}

interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof VARIANTS
  size?: 'sm' | 'md'
  icon?: LucideIcon
  busy?: boolean
}
export function Button({ variant = 'primary', size = 'md', icon: Icon, busy, className = '', children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={busy || rest.disabled}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold whitespace-nowrap transition duration-150 active:scale-[0.97] disabled:opacity-50 disabled:active:scale-100 ${
        size === 'sm' ? 'min-h-9 min-w-24 px-3 text-[13px]' : 'min-h-11 px-4 text-sm'} ${VARIANTS[variant]} ${className}`}
    >
      {Icon && <Icon size={size === 'sm' ? 15 : 18} aria-hidden />}
      {children}
    </button>
  )
}

export function IconButton({ icon: Icon, label, className = '', ...rest }: ComponentProps<'button'> & { icon: LucideIcon; label: string }) {
  return (
    <button type="button" aria-label={label} title={label} {...rest}
      className={`grid size-10 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-sunken hover:text-ink active:scale-95 disabled:opacity-40 ${className}`}>
      <Icon size={18} aria-hidden />
    </button>
  )
}

const TONES = {
  ok: 'bg-ok-bg text-ok-ink', warn: 'bg-warn-bg text-warn-ink', bad: 'bg-bad-bg text-bad-ink', info: 'bg-tint text-on-tint',
}
export type Tone = keyof typeof TONES
export const Badge = memo(function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${TONES[tone]}`}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  )
})
export const StatusBadge = ({ status }: { status: string }) =>
  <Badge tone={status === 'Active' ? 'ok' : 'warn'}>{status}</Badge>

export function Card({ className = '', ...rest }: ComponentProps<'section'>) {
  return <section {...rest} className={`rounded-xl border border-line bg-card ${className}`} />
}

export function PageHeader({ title, note, children }: { title: string; note: string; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div>
        <h1 className="text-[26px] leading-8 tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted">{note}</p>
      </div>
      {children}
    </header>
  )
}

interface StatProps {
  label: string
  value: string | number | undefined
  icon: LucideIcon
  attention?: boolean
  selected?: boolean
  onClick?: () => void
}
/** A headline number. Give it onClick and it becomes a real button. */
export const StatCard = memo(function StatCard({ label, value, icon: Icon, attention, selected, onClick }: StatProps) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick} aria-pressed={onClick && selected !== undefined ? selected : undefined}
      className={`rounded-xl border p-3.5 text-left transition duration-150 sm:p-5 ${selected ? 'border-primary bg-tint' : 'border-line bg-card'} ${
        onClick ? 'hover:-translate-y-0.5 hover:border-primary hover:shadow-md active:translate-y-0' : ''}`}>
      <span className="flex items-center justify-between gap-2 text-[13px] font-semibold text-muted sm:text-sm">
        {label}
        <Icon size={18} aria-hidden className={`max-sm:hidden ${attention ? 'text-warn' : 'text-primary'}`} />
      </span>
      {/* key: a changed number plays the tick animation */}
      <span key={value} className="mt-1.5 block animate-tick font-display text-[22px] leading-8 font-bold tracking-tight sm:text-4xl sm:leading-11">
        {value ?? <span className="block h-8 w-12 animate-pulse rounded bg-sunken sm:h-11" />}
      </span>
    </Tag>
  )
})

export function FilterTabs({ value, onChange, options }: {
  value: string; onChange: (v: string) => void; options: { value: string; label: string }[]
}) {
  return (
    <div role="group" aria-label="Filter" className="flex gap-1 rounded-lg bg-sunken p-1">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={`min-h-8 rounded-md px-3 text-[13px] font-semibold transition ${
            value === o.value ? 'bg-card text-ink shadow-sm' : 'text-muted hover:text-ink'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Message({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-1 px-6 py-12 text-center">
      <p className="font-semibold">{title}</p>
      {note && <p className="max-w-sm text-sm text-muted">{note}</p>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  )
}

export function Loading() {
  return (
    <div role="status" aria-label="Loading" className="grid gap-3 p-5">
      {[0, 1, 2, 3].map((i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-sunken" />)}
    </div>
  )
}
