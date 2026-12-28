import { Minus, Plus, Search } from 'lucide-react'
import { memo } from 'react'
import { api } from '../../api/api'
import { errorMessage } from '../../api/baseQuery'
import type { Product } from '../../api/types'
import { money } from '../../components/format'
import { Button, Card, IconButton, Loading, Message, PageHeader } from '../../components/ui'
import { useListState, useLive, useNotify, useSlashFocus } from '../../hooks'
import { useAppDispatch, useAppSelector } from '../../store'
import { cartCleared, quantitySet, selectCart } from '../../store/cartSlice'

/** Reads only its own quantity, so adding one product re-renders one tile. */
const ProductTile = memo(function ProductTile({ product }: { product: Product }) {
  const dispatch = useAppDispatch()
  const qty = useAppSelector((s) => s.cart[product.id]?.qty ?? 0)
  const left = product.stock - qty
  return (
    <button type="button" disabled={left <= 0} onClick={() => dispatch(quantitySet({ product, qty: qty + 1 }))}
      className={`relative flex flex-col rounded-xl border bg-card p-4 text-left transition duration-150 hover:-translate-y-0.5 hover:border-primary hover:shadow-md active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 ${qty ? 'border-primary' : 'border-line'}`}>
      <span className="pr-7 text-sm font-semibold">{product.name}</span>
      <span className="text-[13px] text-muted">{product.category}</span>
      <span className="mt-auto flex items-baseline justify-between gap-2 pt-4">
        <span className="font-display text-lg font-bold">{money(product.price)}</span>
        <span className={`text-[13px] ${left <= product.reorderAt ? 'font-semibold text-warn' : 'text-muted'}`}>{left > 0 ? `${left} left` : 'None left'}</span>
      </span>
      {qty > 0 && <span key={qty} className="absolute top-3 right-3 grid h-6 min-w-6 animate-tick place-items-center rounded-full bg-primary px-1.5 text-xs font-bold text-on-primary">{qty}</span>}
    </button>
  )
})

function Cart() {
  const dispatch = useAppDispatch()
  const { lines, total } = useAppSelector(selectCart)
  const [sell, { isLoading }] = api.useCreateSaleMutation()
  const notify = useNotify()
  const complete = async () => {
    const work = sell({ lines: lines.map((l) => ({ productId: l.product.id, qty: l.qty })) }).unwrap()
    if (await notify(work, `Sale complete, ${money(total)}`)) dispatch(cartCleared())
  }
  return (
    <Card id="cart" className="scroll-mt-20 self-start lg:sticky lg:top-24">
      <h2 className="border-b border-line px-5 py-4 text-lg">Current sale</h2>
      {!lines.length ? <Message title="No items yet" note="Tap a product to add it." /> : (
        <>
          <ul className="max-h-[45dvh] overflow-y-auto px-5">
            {lines.map(({ product, qty }) => (
              <li key={product.id} className="flex items-center gap-2 border-t border-line py-3 first:border-t-0">
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block font-semibold">{product.name}</span>
                  <span className="text-muted">{money(product.price * qty)}</span>
                </span>
                <IconButton icon={Minus} label={`Remove one ${product.name}`} disabled={isLoading} onClick={() => dispatch(quantitySet({ product, qty: qty - 1 }))} />
                <span className="w-6 text-center font-mono text-sm">{qty}</span>
                <IconButton icon={Plus} label={`Add one ${product.name}`} disabled={isLoading || qty >= product.stock} onClick={() => dispatch(quantitySet({ product, qty: qty + 1 }))} />
              </li>
            ))}
          </ul>
          <div className="grid gap-3 border-t border-line p-5">
            <p className="flex items-baseline justify-between"><span className="text-sm text-muted">Total</span><span className="font-display text-2xl font-bold">{money(total)}</span></p>
            <Button className="min-h-12" busy={isLoading} onClick={complete}>{isLoading ? 'Saving sale…' : 'Complete sale'}</Button>
            <Button variant="ghost" size="sm" disabled={isLoading} onClick={() => dispatch(cartCleared())}>Clear</Button>
          </div>
        </>
      )}
    </Card>
  )
}

function CartBar() {
  const { lines, total } = useAppSelector(selectCart)
  if (!lines.length) return null
  return (
    <button type="button" onClick={() => document.getElementById('cart')?.scrollIntoView({ behavior: 'smooth' })}
      className="fixed inset-x-4 bottom-19 z-20 flex min-h-12 animate-rise items-center justify-between rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary shadow-lg lg:hidden">
      <span>{lines.reduce((n, l) => n + l.qty, 0)} in sale</span><span>View sale, {money(total)}</span>
    </button>
  )
}

export function Sell() {
  const live = useLive()
  const list = useListState(24)
  const searchRef = useSlashFocus()
  const { data: stats } = api.useStaffStatsQuery(undefined, live)
  const { data, error, refetch } = api.useProductsQuery(list.params, live)
  const store = useAppSelector((s) => s.session.user?.storeName)
  return (
    <div className="grid gap-6">
      <PageHeader title="Sell" note={store ?? ''}>
        {stats && <p className="text-sm text-muted">Today: <strong className="text-ink">{stats.salesToday} {stats.salesToday === 1 ? 'sale' : 'sales'}, {money(stats.revenueToday)}</strong></p>}
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="grid content-start gap-4">
          <label className="relative">
            <span className="sr-only">Search products</span>
            <Search size={18} aria-hidden className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
            <input ref={searchRef} type="search" value={list.search} onChange={(e) => list.setSearch(e.target.value)} placeholder="Search products"
              className="min-h-12 w-full rounded-xl border border-line bg-card pr-3 pl-10 text-base placeholder:text-muted focus:outline-2 focus:-outline-offset-1 focus:outline-primary" />
          </label>
          {error && !data ? <Message title="Products didn't load" note={errorMessage(error)}><Button variant="secondary" onClick={refetch}>Try again</Button></Message>
            : !data ? <Loading />
            : !data.items.length ? <Message title="No products found" note={list.search ? 'Try a different search.' : 'Ask your manager to add products to this store.'} />
            : <div className="grid grid-cols-2 gap-3 md:grid-cols-3">{data.items.map((p) => <ProductTile key={p.id} product={p} />)}</div>}
          {data && data.total > data.pageSize && <p className="text-center text-sm text-muted">Showing {data.items.length} of {data.total}. Search to find the rest.</p>}
        </div>
        <Cart />
      </div>
      <CartBar />
    </div>
  )
}
