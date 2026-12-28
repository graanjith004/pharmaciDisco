import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { Product } from '../api/types'
import { signedOut } from './sessionSlice'

export interface CartLine { product: Product; qty: number }
type CartState = Record<string, CartLine>

const slice = createSlice({
  name: 'cart',
  initialState: {} as CartState,
  reducers: {
    /** Set a quantity. Zero removes the line; stock is the ceiling. */
    quantitySet: (s, { payload: { product, qty } }: PayloadAction<CartLine>) => {
      const next = Math.min(qty, product.stock)
      if (next <= 0) delete s[product.id]
      else s[product.id] = { product, qty: next }
    },
    cartCleared: () => ({}),
  },
  extraReducers: (b) => { b.addCase(signedOut, () => ({})) },
})

export const { quantitySet, cartCleared } = slice.actions
export default slice.reducer

export const selectCart = createSelector([(s: { cart: CartState }) => s.cart], (cart) => {
  const lines = Object.values(cart)
  return { lines, total: lines.reduce((sum, l) => sum + l.qty * l.product.price, 0) }
})
