// Small building blocks shared by the customer store screens.
import { ArrowLeft, MapPin } from 'lucide-react'
import { memo, useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type RefObject } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { useAppDispatch, useAppSelector } from '../../store'
import { pincodeSet } from './slice'
import type { ProductQuery, ShopProduct } from './types'
import { discountPct, formatINR, isPincode, subscriptionPrice, subscriptionSaving } from './utils'

export const BASE = '/customer'

// ---------- Hooks ----------

/** Calls `onOutside` when a click lands outside `ref`. The latest callback sits in a ref, so the listener is added once. */
export function useClickOutside(ref: RefObject<HTMLElement | null>, onOutside: () => void, active = true) {
  const cb = useRef(onOutside)
  cb.current = onOutside
  useEffect(() => {
    if (!active) return
    const handler = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) cb.current()
    }
    document.addEventListener('pointerdown', handler)
    return () => document.removeEventListener('pointerdown', handler)
  }, [ref, active])
}

/** IntersectionObserver on a sentinel at the end of the list: no scroll listeners. */
export function useInfiniteScroll(onReachEnd: () => void, enabled: boolean) {
  const sentinel = useRef<HTMLDivElement>(null)
  const cb = useRef(onReachEnd)
  cb.current = onReachEnd
  useEffect(() => {
    const el = sentinel.current
    if (!enabled || !el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((entries) => { if (entries[0].isIntersecting) cb.current() }, { rootMargin: '400px' })
    io.observe(el)
    return () => io.disconnect()
  }, [enabled])
  return sentinel
}

/** Preview URL for a picked file, revoked on change or unmount so the memory is freed. */
export function useObjectUrl(file: Blob | null) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!file) { setUrl(null); return }
    const u = URL.createObjectURL(file)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file])
  return url
}

const LIST_KEYS = ['category', 'q', 'sort', 'minPrice', 'maxPrice', 'minDiscount', 'inStock', 'rx', 'form', 'brand'] as const
export const FILTER_ONLY_KEYS = LIST_KEYS.filter((k) => k !== 'category' && k !== 'q')

/**
 * Category, search, sort and filters live in the URL, not Redux, so the Back
 * button restores the exact list and a link can be shared.
 */
export function useListParams() {
  const [sp, setSp] = useSearchParams()
  const key = sp.toString()
  const params = useMemo(() => {
    const out: ProductQuery = {}
    for (const k of LIST_KEYS) { const v = sp.get(k); if (v) out[k] = v }
    return out
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const update = useCallback((patch: Record<string, string | number | undefined>, opts: { replace?: boolean } = {}) => {
    setSp((prev) => {
      const next = new URLSearchParams(prev)
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined || v === '') next.delete(k)
        else next.set(k, String(v))
      }
      return next
    }, { replace: opts.replace })
  }, [setSp])
  return [params, update] as const
}

// ---------- Components ----------

/** Back one step; if the page was opened directly, back to the store home instead of leaving the site. */
export const BackButton = memo(function BackButton() {
  const navigate = useNavigate()
  const { pathname, search, key } = useLocation()
  if (pathname === BASE && !search) return null
  return (
    <button type="button" className="mc-back" aria-label="Go back"
      onClick={() => (key !== 'default' ? navigate(-1) : navigate(BASE))}>
      <ArrowLeft size={18} aria-hidden /><span className="mc-back-label">Back</span>
    </button>
  )
})

/** Fixed size and native lazy loading: no layout jump, and off-screen images aren't downloaded. */
export const ProductImage = memo(function ProductImage({ src, alt, size = 120, eager = false }: { src: string; alt: string; size?: number; eager?: boolean }) {
  return <img src={src} alt={alt} width={size} height={size} loading={eager ? 'eager' : 'lazy'} decoding="async" className="mc-img" />
})

export const Price = memo(function Price({ mrp, price, large = false }: { mrp: number; price: number; large?: boolean }) {
  const off = discountPct(mrp, price)
  return (
    <div className={`mc-price ${large ? 'mc-price-lg' : ''}`}>
      <span className="mc-price-now">{formatINR(price)}</span>
      {off > 0 && <><s className="mc-price-mrp">{formatINR(mrp)}</s><span className="mc-price-off">{off}% off</span></>}
    </div>
  )
})

/** The subscribe line: small on purpose, with the saving in bold. */
export const SubscribeNote = memo(function SubscribeNote({ product }: { product: Pick<ShopProduct, 'mrp' | 'price' | 'subscription'> }) {
  if (!product.subscription?.eligible) return null
  return (
    <p className="mc-sub-note">
      Subscribe monthly {formatINR(subscriptionPrice(product))} <strong>Save {formatINR(subscriptionSaving(product))}</strong>
    </p>
  )
})

export const RxBadge = () => <span className="mc-rx-badge" title="Prescription needed">Rx</span>

export const Spinner = ({ label = 'Loading' }: { label?: string }) => <div className="mc-spinner" role="status" aria-label={label} />

export const PincodeBox = memo(function PincodeBox() {
  const dispatch = useAppDispatch()
  const pincode = useAppSelector((s) => s.shop.pincode)
  const [editing, setEditing] = useState(!pincode)
  const [value, setValue] = useState(pincode)
  const [error, setError] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!isPincode(value)) return setError('Enter a 6-digit pincode')
    dispatch(pincodeSet(value))
    setError('')
    setEditing(false)
  }
  if (!editing) {
    return (
      <button type="button" className="mc-pincode-chip" onClick={() => setEditing(true)}>
        <MapPin size={15} aria-hidden /> Deliver to <strong>{pincode}</strong>
      </button>
    )
  }
  return (
    <form className="mc-pincode-form" onSubmit={submit}>
      <label htmlFor="mc-pincode" className="sr-only">Delivery pincode</label>
      <input id="mc-pincode" inputMode="numeric" maxLength={6} placeholder="Pincode" value={value}
        onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))} aria-invalid={Boolean(error)} />
      <button type="submit">Set</button>
      {error && <span className="mc-error">{error}</span>}
    </form>
  )
})
