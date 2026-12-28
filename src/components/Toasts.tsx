import { CircleAlert, CircleCheck } from 'lucide-react'
import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '../store'
import { toastRemoved, type Toast } from '../store/uiSlice'

function ToastView({ toast: { id, text, tone } }: { toast: Toast }) {
  const dispatch = useAppDispatch()
  useEffect(() => {
    const timer = setTimeout(() => dispatch(toastRemoved(id)), tone === 'error' ? 6000 : 3500)
    return () => clearTimeout(timer)
  }, [id, tone, dispatch])
  const Icon = tone === 'error' ? CircleAlert : CircleCheck
  return (
    <p className={`flex animate-rise items-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold shadow-lg ${
      tone === 'error' ? 'bg-bad-bg text-bad-ink' : 'bg-ok-bg text-ok-ink'}`}>
      <Icon size={18} aria-hidden className="shrink-0" />{text}
    </p>
  )
}

export function Toasts() {
  const toasts = useAppSelector((s) => s.ui.toasts)
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-20 z-50 grid justify-items-center gap-2 sm:left-auto lg:bottom-6">
      {toasts.map((t) => <ToastView key={t.id} toast={t} />)}
    </div>
  )
}
