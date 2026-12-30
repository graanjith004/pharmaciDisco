import { memo, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { api } from '../../api/api'
import { useAppDispatch, useAppSelector } from '../../store'
import { userChanged } from '../../store/sessionSlice'
import { shopApi } from './api'
import { AddToCartButton } from './catalog'
import { CATEGORIES } from './data'
import { BASE, Price, ProductImage, RxBadge, Spinner, SubscribeNote, useObjectUrl } from './parts'
import {
  orderPlaced, prescriptionAttached, removedFromCart, selectLines, selectNeedsRx, selectTotals, subscribeToggled, type ShopLine,
} from './slice'
import type { Order, ShopProfile } from './types'
import {
  checkPrescriptionFile, FREE_DELIVERY_ABOVE, formatINR, isEmail, isPincode, MAX_PRESCRIPTION_MB, PRESCRIPTION_TYPES,
  resizeImage, subscriptionPrice, subscriptionSaving,
} from './utils'

// ---------- Product ----------

export function ProductPage() {
  const { id = '' } = useParams()
  const { data: p, isLoading, isError } = shopApi.useProductQuery(id)
  if (isLoading) return <Spinner label="Loading product" />
  if (isError || !p) return <div className="mc-notice mc-notice-error">We couldn't find this product. <Link to={BASE}>Back to the store</Link></div>
  const cat = CATEGORIES.find((c) => c.id === p.category)
  return (
    <div className="mc-pdp">
      <nav className="mc-crumbs" aria-label="Breadcrumb">
        <Link to={BASE}>Store</Link> › {cat && <Link to={`${BASE}?category=${cat.id}`}>{cat.name}</Link>}
      </nav>
      <div className="mc-pdp-body">
        <div className="mc-pdp-img"><ProductImage src={p.photo} alt={p.name} size={280} eager /></div>
        <div className="mc-pdp-info">
          <h1>{p.name}</h1>
          <p className="mc-muted">by {p.brand} · {p.packSize}</p>
          <dl className="mc-facts">
            <div><dt>Contains</dt><dd>{p.salt}</dd></div>
            {p.strength !== '—' && <div><dt>Strength</dt><dd>{p.strength}</dd></div>}
            <div><dt>Type</dt><dd>{p.form}</dd></div>
          </dl>
          <Price mrp={p.mrp} price={p.price} large />
          <p className="mc-muted mc-small">MRP includes all taxes</p>
          <SubscribeNote product={p} />
          {p.rxRequired && (
            <div className="mc-notice mc-notice-rx">
              <strong>Prescription needed.</strong> You can add this to your cart now. You'll upload a valid prescription before checkout, and a pharmacist checks it before dispatch.
            </div>
          )}
          {p.stock > 0 && p.stock <= 5 && <p className="mc-low">Only {p.stock} left</p>}
          <AddToCartButton product={p} />
        </div>
      </div>
    </div>
  )
}

// ---------- Prescription ----------

function PrescriptionUpload() {
  const dispatch = useAppDispatch()
  const saved = useAppSelector((s) => s.shop.prescription)
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null) // a styled button opens the hidden file input
  const preview = useObjectUrl(file?.type.startsWith('image/') ? file : null)
  const [upload, { isLoading }] = shopApi.useUploadPrescriptionMutation()

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    const err = checkPrescriptionFile(f)
    setError(err ?? '')
    setFile(err ? null : f ?? null)
  }
  const send = async () => {
    if (!file) return
    try {
      dispatch(prescriptionAttached(await upload(file).unwrap()))
      setFile(null)
    } catch {
      setError("Upload didn't work. Check your connection and try again.")
    }
  }

  if (saved) {
    return (
      <div className="mc-rx-box mc-rx-done">
        <p>✅ Prescription uploaded: <strong>{saved.fileName}</strong></p>
        <p className="mc-muted mc-small">A pharmacist checks it before your order is packed.</p>
        <button type="button" className="mc-link" onClick={() => dispatch(prescriptionAttached(null))}>Replace prescription</button>
      </div>
    )
  }
  return (
    <div className="mc-rx-box">
      <h3>Upload your prescription</h3>
      <p className="mc-small">Some medicines in your cart need a doctor's prescription. Upload a clear photo or PDF that shows the doctor's name, your name, the date and the medicines.</p>
      <input ref={input} type="file" accept={PRESCRIPTION_TYPES.join(',')} capture="environment" onChange={pick} hidden />
      <div className="mc-rx-actions">
        <button type="button" className="mc-btn mc-btn-outline" onClick={() => input.current?.click()}>{file ? 'Choose another file' : 'Choose photo or PDF'}</button>
        {file && <button type="button" className="mc-btn mc-btn-primary" onClick={send} disabled={isLoading}>{isLoading ? 'Uploading…' : 'Upload'}</button>}
      </div>
      {file && <div className="mc-rx-preview">{preview ? <img src={preview} alt="Prescription preview" /> : <span>📄 {file.name}</span>}</div>}
      <p className="mc-muted mc-small">JPG, PNG or PDF, up to {MAX_PRESCRIPTION_MB} MB.</p>
      {error && <p className="mc-error" role="alert">{error}</p>}
    </div>
  )
}

// ---------- Cart ----------

const CartLine = memo(function CartLine({ line }: { line: ShopLine }) {
  const dispatch = useAppDispatch()
  const { product, subscribe } = line
  return (
    <li className="mc-cart-line">
      <Link to={`${BASE}/product/${product.id}`}><ProductImage src={product.photo} alt="" size={72} /></Link>
      <div>
        <Link to={`${BASE}/product/${product.id}`} className="mc-cart-name">{product.name} {product.rxRequired && <RxBadge />}</Link>
        <p className="mc-muted mc-small">{product.packSize}</p>
        {subscribe
          ? <div className="mc-price"><span className="mc-price-now">{formatINR(subscriptionPrice(product))}</span><s className="mc-price-mrp">{formatINR(product.price)}</s></div>
          : <Price mrp={product.mrp} price={product.price} />}
        {product.subscription?.eligible && (
          <label className="mc-sub-toggle">
            <input type="checkbox" checked={subscribe} onChange={() => dispatch(subscribeToggled(product.id))} />
            Subscribe monthly <strong>save {formatINR(subscriptionSaving(product))} each</strong>
          </label>
        )}
      </div>
      <div className="mc-cart-qty">
        <AddToCartButton product={product} compact />
        <button type="button" className="mc-link" onClick={() => dispatch(removedFromCart(product.id))}>Remove</button>
      </div>
    </li>
  )
})

export function CartPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const lines = useAppSelector(selectLines)
  const totals = useAppSelector(selectTotals)
  const needsRx = useAppSelector(selectNeedsRx)
  const { prescription, pincode } = useAppSelector((s) => s.shop)
  const [placeOrder, { isLoading }] = shopApi.usePlaceOrderMutation()
  const [error, setError] = useState('')

  if (lines.length === 0) {
    return <div className="mc-empty"><h1>Your cart is empty</h1><Link to={BASE} className="mc-btn mc-btn-primary">Browse medicines</Link></div>
  }
  const blocked = needsRx && !prescription ? 'Upload your prescription to continue'
    : !pincode ? 'Set your delivery pincode at the top to continue' : null

  const checkout = async () => {
    setError('')
    try {
      const order = await placeOrder({
        items: lines.map((l) => ({ productId: l.productId, qty: l.qty, subscribe: l.subscribe })),
        pincode,
        prescriptionIds: prescription ? [prescription.prescriptionId] : [],
      }).unwrap()
      dispatch(orderPlaced())
      navigate(`${BASE}/order/${order.orderId}`, { replace: true, state: { order } })
    } catch (e) {
      setError((e as { data?: { message?: string } })?.data?.message ?? "Couldn't place the order. Try again.")
    }
  }

  return (
    <div className="mc-cart">
      <div>
        <h1>Cart ({lines.length} {lines.length === 1 ? 'item' : 'items'})</h1>
        <ul className="mc-cart-lines">{lines.map((l) => <CartLine key={l.productId} line={l} />)}</ul>
        {needsRx && <PrescriptionUpload />}
      </div>
      <aside className="mc-summary" aria-label="Order summary">
        <h2>Bill details</h2>
        <dl>
          <div><dt>Total MRP</dt><dd>{formatINR(totals.mrpTotal)}</dd></div>
          <div><dt>Offer discount</dt><dd className="mc-save">−{formatINR(totals.offerDiscount)}</dd></div>
          {totals.subscriptionSaving > 0 && <div><dt>Subscription saving</dt><dd className="mc-save">−{formatINR(totals.subscriptionSaving)}</dd></div>}
          <div><dt>Delivery</dt><dd>{totals.delivery ? formatINR(totals.delivery) : 'Free'}</dd></div>
          <div className="mc-total"><dt>To pay</dt><dd>{formatINR(totals.payable)}</dd></div>
        </dl>
        {totals.totalSaving > 0 && <p className="mc-saving">You save {formatINR(totals.totalSaving)} on this order</p>}
        {totals.delivery > 0 && <p className="mc-muted mc-small">Add {formatINR(FREE_DELIVERY_ABOVE - (totals.payable - totals.delivery))} more for free delivery.</p>}
        {blocked && <p className="mc-notice mc-notice-rx mc-small">{blocked}</p>}
        {error && <p className="mc-error" role="alert">{error}</p>}
        <button type="button" className="mc-btn mc-btn-primary mc-block" disabled={Boolean(blocked) || isLoading} onClick={checkout}>
          {isLoading ? 'Placing order…' : 'Place order'}
        </button>
      </aside>
    </div>
  )
}

export function OrderPlacedPage() {
  const { id } = useParams()
  const order = (useLocation().state as { order?: Order } | null)?.order
  return (
    <div className="mc-empty">
      <h1>Order placed 🎉</h1>
      <p>Your order number is <strong>{id}</strong>.</p>
      {order?.status === 'awaiting_pharmacist' && <p>A pharmacist checks your prescription first. You'll hear from us once it's approved.</p>}
      <Link to={BASE} className="mc-btn mc-btn-primary">Continue shopping</Link>
    </div>
  )
}

// ---------- Profile ----------

const FIELDS = ['name', 'email', 'dob', 'gender', 'address', 'city', 'pincode'] as const
type Field = (typeof FIELDS)[number]
type Values = Record<Field, string>

function validate(v: Values) {
  const e: Partial<Record<Field | 'form', string>> = {}
  if (!v.name.trim()) e.name = 'Enter your full name'
  if (v.email && !isEmail(v.email)) e.email = 'Enter a valid email'
  if (!v.dob) e.dob = 'Enter your date of birth'
  if (!v.address.trim()) e.address = 'Enter your address'
  if (!v.city.trim()) e.city = 'Enter your city'
  if (!isPincode(v.pincode)) e.pincode = 'Enter a 6-digit pincode'
  return e
}

/** Photo and basic details, saved to the customer profile table through PUT /shop/profile. */
export function ProfilePage() {
  const { data: profile, isLoading } = shopApi.useProfileQuery()
  if (isLoading) return <Spinner label="Loading profile" />
  return <ProfileForm profile={profile ?? null} />
}

function ProfileForm({ profile }: { profile: ShopProfile | null }) {
  const user = useAppSelector((s) => s.session.user)
  const dispatch = useAppDispatch()
  const [values, setValues] = useState<Values>(() => ({
    name: profile?.name ?? user?.name ?? '', email: profile?.email ?? user?.email ?? '', dob: profile?.dob ?? '',
    gender: profile?.gender ?? '', address: profile?.address ?? '', city: profile?.city ?? '', pincode: profile?.pincode ?? '',
  }))
  const [errors, setErrors] = useState<ReturnType<typeof validate>>({})
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [photoError, setPhotoError] = useState('')
  const photoInput = useRef<HTMLInputElement>(null)
  const firstError = useRef<HTMLInputElement>(null)
  const preview = useObjectUrl(photo)
  const [save, { isLoading, isSuccess }] = shopApi.useSaveProfileMutation()
  const [updateMe] = api.useUpdateMeMutation()

  useEffect(() => { firstError.current?.focus() }, [errors]) // jump to the first problem

  const set = (k: Field) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setValues((v) => ({ ...v, [k]: e.target.value }))
  const pickPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) return setPhotoError('Choose an image file')
    setPhotoError('')
    setPhoto(await resizeImage(f))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs = validate(values)
    setErrors(errs)
    if (Object.keys(errs).length) return
    const form = new FormData()
    for (const k of FIELDS) form.append(k, values[k].trim())
    if (photo) form.append('photo', photo, 'profile.jpg')
    try {
      await save(form).unwrap()
      // Keep the account name in step, so the header and the tenant's customer list show it too.
      if (values.name.trim() !== user?.name) dispatch(userChanged(await updateMe({ name: values.name.trim() }).unwrap()))
    } catch (err) {
      setErrors({ form: (err as { data?: { message?: string } })?.data?.message ?? "Couldn't save. Try again." })
    }
  }

  const field = (name: Field, label: string, props: Record<string, unknown> = {}) => {
    const err = errors[name]
    return (
      <div className="mc-field">
        <label htmlFor={`mc-pf-${name}`}>{label}</label>
        <input id={`mc-pf-${name}`} value={values[name]} onChange={set(name)} aria-invalid={Boolean(err)}
          ref={err && Object.keys(errors)[0] === name ? firstError : undefined} {...props} />
        {err && <p className="mc-error">{err}</p>}
      </div>
    )
  }
  const photoSrc = preview ?? profile?.photoUrl

  return (
    <div className="mc-profile">
      <h1>Your profile</h1>
      <p className="mc-muted">We use these details for delivery and for your prescriptions.</p>
      <form onSubmit={submit} className="mc-form" noValidate>
        <div className="mc-avatar-row">
          <div className="mc-avatar">{photoSrc ? <img src={photoSrc} alt="Your photo" width={96} height={96} /> : <span aria-hidden>👤</span>}</div>
          <input ref={photoInput} type="file" accept="image/*" onChange={pickPhoto} hidden />
          <button type="button" className="mc-btn mc-btn-outline" onClick={() => photoInput.current?.click()}>{photoSrc ? 'Change photo' : 'Add photo'}</button>
          {photoError && <p className="mc-error">{photoError}</p>}
        </div>
        {field('name', 'Full name', { autoComplete: 'name' })}
        {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
        <div className="mc-field-row">
          {field('dob', 'Date of birth', { type: 'date', max: new Date().toISOString().slice(0, 10) })}
          <div className="mc-field">
            <label htmlFor="mc-pf-gender">Gender</label>
            <select id="mc-pf-gender" value={values.gender} onChange={set('gender')}>
              <option value="">Prefer not to say</option><option>Female</option><option>Male</option><option>Other</option>
            </select>
          </div>
        </div>
        {field('address', 'Address', { autoComplete: 'street-address' })}
        <div className="mc-field-row">
          {field('city', 'City', { autoComplete: 'address-level2' })}
          {field('pincode', 'Pincode', { inputMode: 'numeric', maxLength: 6, autoComplete: 'postal-code' })}
        </div>
        {errors.form && <p className="mc-error" role="alert">{errors.form}</p>}
        {isSuccess && <p className="mc-saved" role="status">Saved ✓</p>}
        <button type="submit" className="mc-btn mc-btn-primary mc-block" disabled={isLoading}>{isLoading ? 'Saving…' : 'Save details'}</button>
      </form>
    </div>
  )
}
