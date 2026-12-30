import { lazy, Suspense, useLayoutEffect } from 'react'
import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router'
import type { Role } from '../api/types'
import { Toasts } from '../components/Toasts'
import { Loading } from '../components/ui'
import Login from '../features/auth/Login'
import { useAppSelector } from '../store'
import { homeOf } from './nav'
import { Shell } from './Shell'

// One bundle per role: staff never download admin screens.
const AdminRoutes = lazy(() => import('../features/admin/routes'))
const TenantRoutes = lazy(() => import('../features/tenant/routes'))
const StaffRoutes = lazy(() => import('../features/staff/routes'))
const CustomerRoutes = lazy(() => import('../features/customer/routes'))
const AREAS = [['admin', AdminRoutes], ['tenant', TenantRoutes], ['user', StaffRoutes], ['customer', CustomerRoutes]] as const

/**
 * Sends people to their own workspace. This keeps the screens tidy;
 * the API must still check the role on every request.
 */
function RequireRole({ role }: { role: Role }) {
  const mine = useAppSelector((s) => s.session.user?.role)
  if (!mine) return <Navigate to="/login" replace />
  if (mine !== role) return <Navigate to={homeOf(mine)} replace />
  // Customers get the MediCart store layout instead of the back-office shell.
  return role === 'customer' ? <Outlet /> : <Shell role={role} />
}

export function App() {
  const role = useAppSelector((s) => s.session.user?.role)
  const theme = useAppSelector((s) => s.ui.theme)
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.role = role ?? 'admin'
  }, [theme, role])

  return (
    <HashRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/login" element={role ? <Navigate to={homeOf(role)} replace /> : <Login />} />
          {AREAS.map(([name, Area]) => (
            <Route key={name} path={`/${name}`} element={<RequireRole role={name} />}>
              <Route path="*" element={<Area />} />
              <Route index element={<Area />} />
            </Route>
          ))}
          <Route path="*" element={<Navigate to={role ? homeOf(role) : '/login'} replace />} />
        </Routes>
      </Suspense>
      <Toasts />
    </HashRouter>
  )
}
