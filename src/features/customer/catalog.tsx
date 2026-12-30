import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAppDispatch, useAppSelector } from '../../store'
import { shopApi } from './api'
import { BASE, FILTER_ONLY_KEYS, Price, ProductImage, RxBadge, Spinner, SubscribeNote, useInfiniteScroll, useListParams } from './parts'
import { addedToCart, MAX_QTY, qtySet, selectQty, type CartProduct } from './slice'
import type { ProductFacets, ProductQuery, ShopProduct } from './types'

// ---------- Add to cart ----------

/**
 * Checks stock, and delivery to the saved pincode, before adding.
 * Each button reads only its own product's quantity, so adding one item
 * re-renders one card, not the whole grid.
 */
export const AddToCartButton = memo(function AddToCartButton({ product, compact = false }: { product: CartProduct; compact?: boolean }) {
  const dispatch = useAppDispatch()
  const qty = useAppSelector(selectQty(product.id))
  const pincode = useAppSelector((s) => s.shop.pincode)
  const [check, { isLoading }] = shopApi.useCheckAvailabilityMutation()
  const [message, setMessage] = useState('')

  const add = async (want: number) => {
    setMessage('')
    try {
      const res = await check({ productId: product.id, qty: want, pincode }).unwrap()
      if (!res.available) return setMessage(res.message)
      if (qty === 0) dispatch(addedToCart({ product }))
      else dispatch(qtySet({ productId: product.id, qty: want }))
      if (res.deliverable === null) setMessage('Added. Set your pincode to see delivery time.')
      else if (res.eta && qty === 0) setMessage(`Added. Delivery: ${res.eta}`)
    } catch {
      setMessage("Couldn't check stock. Try again.")
    }
  }

  if (product.stock === 0) return <button type="button" className="mc-btn mc-btn-muted" disabled>Out of stock</button>
  return (
    <div className={`mc-atc ${compact ? 'mc-atc-compact' : ''}`}>
      {qty === 0 ? (
        <button type="button" className="mc-btn mc-btn-primary" onClick={() => add(1)} disabled={isLoading}>
          {isLoading ? 'Checking…' : 'Add to cart'}
        </button>
      ) : (
        <div className="mc-stepper" role="group" aria-label={`Quantity of ${product.name}`}>
          <button type="button" aria-label="Remove one" onClick={() => dispatch(qtySet({ productId: product.id, qty: qty - 1 }))}>−</button>
          <span aria-live="polite">{isLoading ? '…' : qty}</span>
          <button type="button" aria-label="Add one" disabled={isLoading || qty >= MAX_QTY} onClick={() => add(qty + 1)}>+</button>
        </div>
      )}
      {message && <p className="mc-atc-msg" role="status">{message}</p>}
    </div>
  )
})

// ---------- Product card ----------

/** React.memo: when a new page loads, cards whose product didn't change are skipped. */
const ProductCard = memo(function ProductCard({ product: p, eager }: { product: ShopProduct; eager: boolean }) {
  return (
    <article className="mc-card">
      <Link to={`${BASE}/product/${p.id}`} className="mc-card-link">
        <div className="mc-card-img">
          <ProductImage src={p.photo} alt={p.name} eager={eager} />
          {p.rxRequired && <RxBadge />}
        </div>
        <h3 className="mc-card-title">{p.name}</h3>
        <p className="mc-card-meta">{p.strength !== '—' && `${p.strength} · `}{p.packSize}</p>
        <p className="mc-card-salt">{p.salt}</p>
      </Link>
      <Price mrp={p.mrp} price={p.price} />
      <SubscribeNote product={p} />
      {p.stock > 0 && p.stock <= 5 && <p className="mc-low">Only {p.stock} left</p>}
      {p.rxRequired && <p className="mc-rx-note">Prescription needed</p>}
      <AddToCartButton product={p} compact />
    </article>
  )
})

// ---------- Left nav ----------

/** Left nav on desktop, a scrollable row of chips on phones (CSS only). */
const CategoryNav = memo(function CategoryNav({ selected, onSelect }: { selected?: string; onSelect: (id?: string) => void }) {
  const { data: categories = [], isLoading } = shopApi.useCategoriesQuery()
  return (
    <nav className="mc-cat-nav" aria-label="Categories">
      <h2 className="mc-cat-title">Shop by need</h2>
      <ul>
        <li>
          <button type="button" className={!selected ? 'active' : ''} aria-current={!selected || undefined} onClick={() => onSelect(undefined)}>
            <span aria-hidden>🏪</span> All products
          </button>
        </li>
        {isLoading && <li className="mc-muted">Loading…</li>}
        {categories.map((c) => (
          <li key={c.id}>
            <button type="button" className={selected === c.id ? 'active' : ''} aria-current={selected === c.id || undefined} onClick={() => onSelect(c.id)}>
              <span aria-hidden>{c.icon}</span> {c.name}<span className="mc-cat-count">{c.count}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
})

// ---------- Filters ----------

type Patch = Record<string, string | number | undefined>
const DISCOUNTS = [10, 20, 30]

/** Writes to the URL. Price boxes commit on blur or Enter, so typing "500" sends one request, not three. */
const FilterPanel = memo(function FilterPanel({ params, facets, onChange, onClear }: {
  params: ProductQuery; facets?: ProductFacets; onChange: (p: Patch) => void; onClear: () => void
}) {
  const [minP, setMinP] = useState(params.minPrice ?? '')
  const [maxP, setMaxP] = useState(params.maxPrice ?? '')
  useEffect(() => { setMinP(params.minPrice ?? ''); setMaxP(params.maxPrice ?? '') }, [params.minPrice, params.maxPrice])
  const forms = params.form?.split(',') ?? []
  const brands = params.brand?.split(',') ?? []
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]).join(',')
  const commitPrice = () => onChange({ minPrice: minP, maxPrice: maxP })

  return (
    <div className="mc-filters">
      <div className="mc-filters-head"><h2>Filters</h2><button type="button" className="mc-link" onClick={onClear}>Clear all</button></div>
      <fieldset>
        <legend>Availability</legend>
        <label><input type="checkbox" checked={params.inStock === 'true'} onChange={(e) => onChange({ inStock: e.target.checked ? 'true' : '' })} /> In stock only</label>
      </fieldset>
      <fieldset>
        <legend>Prescription</legend>
        {([['', 'Any'], ['no', 'No prescription needed'], ['yes', 'Prescription medicines']] as const).map(([v, label]) => (
          <label key={label}><input type="radio" name="mc-rx" checked={(params.rx ?? '') === v} onChange={() => onChange({ rx: v })} /> {label}</label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Discount</legend>
        {DISCOUNTS.map((d) => (
          <label key={d}><input type="radio" name="mc-disc" checked={params.minDiscount === String(d)} onChange={() => onChange({ minDiscount: d })} /> {d}% off or more</label>
        ))}
        {params.minDiscount && <button type="button" className="mc-link" onClick={() => onChange({ minDiscount: '' })}>Any discount</button>}
      </fieldset>
      <fieldset>
        <legend>Price (₹)</legend>
        <form className="mc-price-range" onSubmit={(e) => { e.preventDefault(); commitPrice() }}>
          <input inputMode="numeric" aria-label="Minimum price" placeholder="Min" value={minP} onChange={(e) => setMinP(e.target.value.replace(/\D/g, ''))} onBlur={commitPrice} />
          <span>to</span>
          <input inputMode="numeric" aria-label="Maximum price" placeholder={facets?.priceMax ? `Max ${facets.priceMax}` : 'Max'} value={maxP} onChange={(e) => setMaxP(e.target.value.replace(/\D/g, ''))} onBlur={commitPrice} />
        </form>
      </fieldset>
      {facets && facets.forms.length > 1 && (
        <fieldset>
          <legend>Type</legend>
          {facets.forms.map((f) => <label key={f}><input type="checkbox" checked={forms.includes(f)} onChange={() => onChange({ form: toggle(forms, f) })} /> {f}</label>)}
        </fieldset>
      )}
      {facets && facets.brands.length > 1 && (
        <fieldset className="mc-brands">
          <legend>Brand</legend>
          {facets.brands.map((b) => <label key={b}><input type="checkbox" checked={brands.includes(b)} onChange={() => onChange({ brand: toggle(brands, b) })} /> {b}</label>)}
        </fieldset>
      )}
    </div>
  )
})

// ---------- Store page ----------

const SORTS = [
  ['relevance', 'Relevance'], ['popular', 'Popular'], ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'], ['discount', 'Biggest discount'], ['name', 'Name A–Z'],
] as const

export function StorePage() {
  const [params, update] = useListParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const topRef = useRef<HTMLElement>(null)
  const { data: categories } = shopApi.useCategoriesQuery()
  const { data, isLoading, isFetching, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    shopApi.useProductsInfiniteQuery(params)

  // useMemo: flatten the loaded pages only when they change.
  const products = useMemo(() => data?.pages.flatMap((p) => p.items) ?? [], [data])
  const total = data?.pages[0]?.total ?? 0
  const facets = data?.pages[0]?.facets

  // useCallback keeps these the same between renders, so the memo'd nav and filters don't re-render for nothing.
  const selectCategory = useCallback((category?: string) => update({ category, form: '', brand: '' }), [update])
  const changeFilters = useCallback((patch: Patch) => update(patch, { replace: true }), [update])
  const clearFilters = useCallback(() => update(Object.fromEntries(FILTER_ONLY_KEYS.map((k) => [k, ''])), { replace: true }), [update])

  const sentinel = useInfiniteScroll(() => { if (hasNextPage && !isFetchingNextPage) fetchNextPage() }, hasNextPage)
  useEffect(() => { topRef.current?.scrollIntoView?.({ block: 'start' }) }, [params.category, params.q])

  const catName = categories?.find((c) => c.id === params.category)?.name
  const heading = params.q ? `Results for “${params.q}”${catName ? ` in ${catName}` : ''}` : catName ?? 'All products'
  const activeFilters = FILTER_ONLY_KEYS.filter((k) => k !== 'sort' && params[k]).length

  return (
    <div className="mc-store">
      <aside className="mc-side">
        <CategoryNav selected={params.category} onSelect={selectCategory} />
        <div className={`mc-side-filters ${filtersOpen ? 'open' : ''}`}>
          <FilterPanel params={params} facets={facets} onChange={changeFilters} onClear={clearFilters} />
          <button type="button" className="mc-btn mc-btn-primary mc-filters-done" onClick={() => setFiltersOpen(false)}>Show {total} products</button>
        </div>
      </aside>

      <section className="mc-main" ref={topRef} aria-busy={isFetching}>
        <div className="mc-toolbar">
          <div><h1>{heading}</h1><p className="mc-muted">{isLoading ? 'Loading…' : `${total} products`}</p></div>
          <div className="mc-toolbar-actions">
            <button type="button" className="mc-btn mc-btn-outline mc-filters-toggle" onClick={() => setFiltersOpen(true)}>
              Filters{activeFilters ? ` (${activeFilters})` : ''}
            </button>
            <label className="mc-sort">
              <span>Sort by</span>
              <select value={params.sort ?? 'relevance'} onChange={(e) => changeFilters({ sort: e.target.value === 'relevance' ? '' : e.target.value })}>
                {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          </div>
        </div>

        {isError && <div className="mc-notice mc-notice-error">Couldn't load products. <button type="button" className="mc-link" onClick={() => refetch()}>Try again</button></div>}
        {isLoading && <Spinner label="Loading products" />}
        {!isLoading && !isError && products.length === 0 && (
          <div className="mc-empty">
            <p>No products match these filters.</p>
            {activeFilters > 0 && <button type="button" className="mc-btn mc-btn-outline" onClick={clearFilters}>Clear filters</button>}
          </div>
        )}
        {/* While a new filter loads, the old list stays (dimmed) instead of flashing empty. */}
        <div className={`mc-grid ${isFetching && !isFetchingNextPage ? 'mc-stale' : ''}`}>
          {products.map((p, i) => <ProductCard key={p.id} product={p} eager={i < 4} />)}
        </div>
        <div ref={sentinel} className="mc-sentinel" aria-hidden />
        {isFetchingNextPage && <Spinner label="Loading more" />}
        {hasNextPage && !isFetchingNextPage && <button type="button" className="mc-btn mc-btn-outline mc-load-more" onClick={() => fetchNextPage()}>Load more</button>}
      </section>
    </div>
  )
}
