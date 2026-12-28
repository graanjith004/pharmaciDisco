import { LogOut, Moon, Plus, Sun } from 'lucide-react'
import { memo, Suspense } from 'react'
import { NavLink, Outlet } from 'react-router'
import type { Role } from '../api/types'
import { time } from '../components/format'
import { Badge, IconButton, Loading } from '../components/ui'
import { useAppDispatch, useAppSelector } from '../store'
import { signedOut } from '../store/sessionSlice'
import { liveToggled, themeToggled } from '../store/uiSlice'
import { NAV, ROLE_LABEL } from './nav'

export const Logo = () => (
  <span className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight whitespace-nowrap">
    <span className="grid size-8 place-items-center rounded-lg bg-primary text-on-primary"><Plus size={20} strokeWidth={3} aria-hidden /></span>
    RETAIL SAAS
  </span>
)

export function ThemeButton() {
  const dispatch = useAppDispatch()
  const dark = useAppSelector((s) => s.ui.theme === 'dark')
  return <IconButton icon={dark ? Sun : Moon} label={dark ? 'Use light theme' : 'Use dark theme'} onClick={() => dispatch(themeToggled())} />
}

/** Its own component so the ticking time re-renders this pill and nothing else. */
const LivePill = memo(function LivePill() {
  const dispatch = useAppDispatch()
  const { live, offline, lastSync } = useAppSelector((s) => s.ui)
  const [dot, label] = offline ? ['bg-bad', 'Offline'] : live ? ['bg-ok', 'Live'] : ['bg-muted', 'Paused']
  return (
    <button type="button" aria-pressed={live} onClick={() => dispatch(liveToggled())}
      title={live ? 'Updating every 5 seconds. Click to pause.' : 'Click to resume live updates.'}
      className="flex min-h-9 items-center gap-2 rounded-full border border-line px-3 text-[13px] font-semibold transition hover:border-primary active:scale-95">
      <span className="relative flex size-2">
        {live && !offline && <span className="absolute size-full animate-ping rounded-full bg-ok opacity-60" />}
        <span className={`relative size-2 rounded-full ${dot}`} />
      </span>
      {label}
      {lastSync && <span className="hidden font-mono text-xs font-normal text-muted sm:inline">{time(lastSync)}</span>}
    </button>
  )
})

export function Shell({ role }: { role: Role }) {
  const dispatch = useAppDispatch()
  const user = useAppSelector((s) => s.session.user)
  const items = NAV[role]
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}
        className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:absolute focus:m-3">Skip to content</a>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-line bg-card px-4 lg:px-6">
        <span className="max-sm:[&>span]:text-[0px] max-sm:[&>span]:gap-0"><Logo /></span>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <LivePill />
          <Badge tone="info">{ROLE_LABEL[role]}</Badge>
          <ThemeButton />
          <IconButton icon={LogOut} label="Log out" onClick={() => dispatch(signedOut())} />
        </div>
      </header>
      <div className="flex flex-1">
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-60 shrink-0 flex-col justify-between border-r border-line bg-sunken p-4 lg:flex">
          <nav aria-label="Main" className="grid gap-1">
            {items.map(({ path, label, icon: Icon }, i) => (
              <NavLink key={path} to={path} end={i === 0} className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition ${
                  isActive ? 'bg-primary text-on-primary' : 'text-muted hover:bg-card hover:text-ink'}`}>
                <Icon size={19} aria-hidden />{label}
              </NavLink>
            ))}
          </nav>
          <div className="min-w-0 px-3 text-[13px]">
            <p className="truncate font-semibold">{user?.name}</p>
            <p className="truncate text-muted">{user?.storeName || user?.tenantName || user?.email}</p>
          </div>
        </aside>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl min-w-0 p-4 pb-24 outline-none sm:p-6 sm:pb-24 lg:p-8">
          <Suspense fallback={<Loading />}><Outlet /></Suspense>
        </main>
      </div>
      {/* Phones and tablets get a thumb-friendly bottom bar. */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
        {items.map(({ path, label, icon: Icon }, i) => (
          <NavLink key={path} to={path} end={i === 0} className={({ isActive }) =>
            `flex min-h-15 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${isActive ? 'text-primary' : 'text-muted'}`}>
            <Icon size={21} aria-hidden /><span className="whitespace-nowrap">{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
