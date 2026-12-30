import { ChevronRight, ShieldCheck, ShoppingBag, ShoppingCart, Store } from 'lucide-react'
import { useId, type FormEvent } from 'react'
import { api } from '../../api/api'
import { errorMessage, IS_DEMO } from '../../api/baseQuery'
import { Logo, ThemeButton } from '../../app/Shell'
import { Button } from '../../components/ui'
import { useAppDispatch, useAppSelector } from '../../store'
import { signedIn } from '../../store/sessionSlice'

const DEMO = [
  { email: 'admin@retail.test', icon: ShieldCheck, label: 'Admin', note: 'Runs the platform' },
  { email: 'tenant@retail.test', icon: Store, label: 'Tenant', note: 'Owns ABC Pharmacy' },
  { email: 'user@retail.test', icon: ShoppingCart, label: 'Staff', note: 'Sells at the counter' },
  { email: 'customer@retail.test', icon: ShoppingBag, label: 'Customer', note: 'Shops online at ABC Pharmacy' },
]
const INPUT = 'min-h-12 w-full rounded-lg border border-line bg-card px-3.5 text-base focus:outline-2 focus:-outline-offset-1 focus:outline-primary'

export default function Login() {
  const id = useId()
  const dispatch = useAppDispatch()
  const notice = useAppSelector((s) => s.session.notice)
  const [login, { isLoading, error }] = api.useLoginMutation()

  const signIn = async (email: string, password: string) => {
    const { data } = await login({ email, password })
    if (data) dispatch(signedIn(data))
  }
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    signIn(String(form.get('email')), String(form.get('password')))
  }
  const message = error ? errorMessage(error) : notice

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-[#0037b0] p-12 text-white lg:flex lg:flex-col lg:justify-end">
        {/* The pharmacy cross, cropped large */}
        <div aria-hidden className="absolute -top-24 -right-24 size-[36rem]">
          <div className="absolute inset-y-0 left-1/3 w-1/3 rounded-3xl bg-[#1d4ed8]" />
          <div className="absolute inset-x-0 top-1/3 h-1/3 rounded-3xl bg-[#1d4ed8]" />
          <div className="absolute top-1/3 left-1/3 size-1/3 bg-[#fd651e]" />
        </div>
        <h2 className="relative max-w-md text-[44px] leading-[1.08] tracking-tight">Every store, shelf and sale in one place.</h2>
        <p className="relative mt-4 max-w-sm text-[#cad3ff]">Admins, pharmacy owners, counter staff and online customers each sign in to their own space.</p>
      </section>

      <main className="flex flex-col p-5 sm:p-8">
        <div className="flex items-center justify-between"><Logo /><ThemeButton /></div>
        <div className="m-auto w-full max-w-sm animate-rise py-10">
          <h1 className="text-3xl tracking-tight">Sign in</h1>
          <form onSubmit={submit} className="mt-6 grid gap-4">
            <div className="grid gap-1.5">
              <label htmlFor={`${id}e`} className="text-sm font-semibold">Email</label>
              <input id={`${id}e`} name="email" type="email" required autoComplete="username" className={INPUT} />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor={`${id}p`} className="text-sm font-semibold">Password</label>
              <input id={`${id}p`} name="password" type="password" required autoComplete="current-password" className={INPUT} />
            </div>
            {message && <p role="alert" className="rounded-lg bg-bad-bg px-3 py-2.5 text-sm text-bad-ink">{message}</p>}
            <Button type="submit" busy={isLoading} className="min-h-12">{isLoading ? 'Signing in…' : 'Sign in'}</Button>
          </form>

          {IS_DEMO && (
            <div className="mt-9">
              <h2 className="text-base">Try the demo as</h2>
              <ul className="mt-3 overflow-hidden rounded-xl border border-line bg-card">
                {DEMO.map(({ email, icon: Icon, label, note }) => (
                  <li key={email} className="border-t border-line first:border-t-0">
                    <button type="button" disabled={isLoading} onClick={() => signIn(email, 'demo1234')}
                      className="group flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-tint disabled:opacity-50">
                      <Icon size={20} aria-hidden className="text-primary" />
                      <span className="flex-1"><span className="block text-sm font-semibold">{label}</span><span className="text-[13px] text-muted">{note}</span></span>
                      <ChevronRight size={18} aria-hidden className="text-muted transition group-hover:translate-x-1" />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[13px] text-muted">Sample data, saved only in this browser.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
