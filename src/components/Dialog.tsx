import { X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { errorMessage } from '../api/baseQuery'
import { Button, IconButton } from './ui'

const FRAMES = {
  drawer: 'drawer mr-0 ml-auto h-dvh max-h-none w-full max-w-md border-l',
  modal: 'modal m-auto w-[calc(100%-32px)] max-w-md rounded-xl border',
}

/** Mount it to open it. Built on <dialog>, so focus is trapped and restored by the browser. */
function Dialog({ title, frame, onClose, children }: {
  title: string; frame: keyof typeof FRAMES; onClose: () => void; children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const el = ref.current!
    if (!el.open) el.showModal()
  }, [])
  return createPortal(
    <dialog ref={ref} aria-labelledby={id} onClose={onClose}
      onPointerDown={(e) => { if (e.target === ref.current) ref.current?.close() }}
      className={`border-line bg-card p-0 text-ink shadow-xl ${FRAMES[frame]}`}>
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-line py-3 pr-3 pl-5">
          <h2 id={id} className="text-lg">{title}</h2>
          <IconButton icon={X} label="Close" onClick={() => ref.current?.close()} />
        </header>
        {children}
      </div>
    </dialog>,
    document.body,
  )
}

export interface Field {
  name: string
  label: string
  type?: 'text' | 'email' | 'number' | 'select'
  options?: { value: string; label: string }[]
  value?: string | number
  placeholder?: string
  hint?: string
  min?: number
  max?: number
  step?: number | 'any'
}

const INPUT = 'min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base transition focus:border-primary focus:outline-2 focus:-outline-offset-1 focus:outline-primary sm:text-sm'

export function FormField({ field: f }: { field: Field }) {
  const id = useId()
  const shared = { id, name: f.name, defaultValue: f.value, required: true, className: INPUT, 'aria-describedby': f.hint ? `${id}-hint` : undefined }
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold">{f.label}</label>
      {f.type === 'select'
        ? <select {...shared}>{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        : <input {...shared} type={f.type ?? 'text'} placeholder={f.placeholder} min={f.min} max={f.max} step={f.step}
            maxLength={120} autoComplete="off" />}
      {f.hint && <p id={`${id}-hint`} className="text-[13px] text-muted">{f.hint}</p>}
    </div>
  )
}

/** A whole create or edit form from a list of fields. Number fields arrive as numbers. */
export function FormDrawer({ title, fields, submitLabel, onSubmit, onClose }: {
  title: string
  fields: Field[]
  submitLabel: string
  onSubmit: (values: Record<string, string | number>) => Promise<unknown>
  onClose: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const values = Object.fromEntries(fields.map((f) => {
      const v = String(data.get(f.name) ?? '')
      return [f.name, f.type === 'number' ? Number(v) : v]
    }))
    setBusy(true)
    setError('')
    try {
      await onSubmit(values)
      onClose()
    } catch (err) {
      setError(errorMessage(err)) // keep the drawer open so nothing typed is lost
      setBusy(false)
    }
  }

  return (
    <Dialog title={title} frame="drawer" onClose={onClose}>
      <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
        <div className="grid flex-1 content-start gap-5 overflow-y-auto p-5">
          {fields.map((f) => <FormField key={f.name} field={f} />)}
          {error && <p role="alert" className="rounded-lg bg-bad-bg px-3 py-2.5 text-sm text-bad-ink">{error}</p>}
        </div>
        <footer className="flex justify-end gap-2 border-t border-line p-4">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" busy={busy}>{busy ? 'Saving…' : submitLabel}</Button>
        </footer>
      </form>
    </Dialog>
  )
}

export function ConfirmDialog({ title, note, confirmLabel, onConfirm, onClose }: {
  title: string; note: string; confirmLabel: string; onConfirm: () => void; onClose: () => void
}) {
  return (
    <Dialog title={title} frame="modal" onClose={onClose}>
      <p className="p-5 text-sm text-muted">{note}</p>
      <footer className="flex justify-end gap-2 border-t border-line p-4">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="danger" onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</Button>
      </footer>
    </Dialog>
  )
}
