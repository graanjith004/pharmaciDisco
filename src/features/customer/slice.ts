import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { signedOut } from '../../store/sessionSlice'
import type { Prescription, ShopProduct } from './types'
import { computeTotals } from './utils'

export const MAX_QTY = 10

/** What the cart keeps of a product, so the cart page renders with no request. The API re-prices at checkout. */
export type CartProduct = Pick<ShopProduct, 'id' | 'name' | 'strength' | 'packSize' | 'mrp' | 'price' | 'photo' | 'rxRequired' | 'subscription'> & { stock?: number }
export interface ShopLine { productId: string; qty: number; subscribe: boolean; product: CartProduct }
export interface ShopState { items: Record<string, ShopLine>; prescription: Prescription | null; pincode: string }

export const SHOP_KEY = 'medicart-cart-v1'
function saved(): ShopState | null {
  try { return JSON.parse(localStorage.getItem(SHOP_KEY) ?? 'null') as ShopState | null } catch { return null }
}
const initial: ShopState = { items: {}, prescription: null, pincode: '' }

const snapshot = (p: CartProduct): CartProduct => ({
  id: p.id, name: p.name, strength: p.strength, packSize: p.packSize, mrp: p.mrp, price: p.price,
  photo: p.photo, rxRequired: p.rxRequired, subscription: p.subscription,
})

const slice = createSlice({
  name: 'shop', // not "cart": the staff counter already has a cart slice
  initialState: saved() ?? initial,
  reducers: {
    addedToCart: (s, { payload: { product, qty = 1 } }: PayloadAction<{ product: CartProduct; qty?: number }>) => {
      const line = s.items[product.id]
      if (line) line.qty = Math.min(MAX_QTY, line.qty + qty)
      else s.items[product.id] = { productId: product.id, qty: Math.min(MAX_QTY, qty), subscribe: false, product: snapshot(product) }
    },
    qtySet: (s, { payload: { productId, qty } }: PayloadAction<{ productId: string; qty: number }>) => {
      if (qty <= 0) delete s.items[productId]
      else if (s.items[productId]) s.items[productId].qty = Math.min(MAX_QTY, qty)
    },
    removedFromCart: (s, { payload }: PayloadAction<string>) => { delete s.items[payload] },
    subscribeToggled: (s, { payload }: PayloadAction<string>) => {
      const line = s.items[payload]
      if (line?.product.subscription?.eligible) line.subscribe = !line.subscribe
    },
    prescriptionAttached: (s, { payload }: PayloadAction<Prescription | null>) => { s.prescription = payload },
    pincodeSet: (s, { payload }: PayloadAction<string>) => { s.pincode = payload },
    orderPlaced: (s) => ({ ...initial, pincode: s.pincode }),
  },
  // One shopper's cart never shows to the next person on this device.
  extraReducers: (b) => { b.addCase(signedOut, () => initial) },
})

export const { addedToCart, qtySet, removedFromCart, subscribeToggled, prescriptionAttached, pincodeSet, orderPlaced } = slice.actions
export default slice.reducer

type S = { shop: ShopState }
// Memoized selectors: a component re-renders only when its result changes.
export const selectLines = createSelector([(s: S) => s.shop.items], (items) => Object.values(items))
export const selectCount = createSelector([selectLines], (lines) => lines.reduce((n, l) => n + l.qty, 0))
export const selectTotals = createSelector([selectLines], computeTotals)
export const selectNeedsRx = createSelector([selectLines], (lines) => lines.some((l) => l.product.rxRequired))
export const selectQty = (id: string) => (s: S) => s.shop.items[id]?.qty ?? 0
