import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'
import { useDispatch, useSelector } from 'react-redux'
import { api } from '../api/api'
import cart from './cartSlice'
import { shopApi } from '../features/customer/api'
import shop, { SHOP_KEY } from '../features/customer/slice'
import session, { SESSION_KEY, signedIn, signedOut, userChanged } from './sessionSlice'
import { tabStorage } from './storage'
import ui, { synced, wentOffline } from './uiSlice'

const effects = createListenerMiddleware()

export const store = configureStore({
  reducer: { [api.reducerPath]: api.reducer, [shopApi.reducerPath]: shopApi.reducer, session, ui, cart, shop },
  middleware: (getDefault) => getDefault().prepend(effects.middleware).concat(api.middleware, shopApi.middleware),
})

export type RootState = ReturnType<typeof store.getState>
export const useAppSelector = useSelector.withTypes<RootState>()
export const useAppDispatch = useDispatch.withTypes<typeof store.dispatch>()

const saveSession = () => {
  const { token, user } = store.getState().session
  tabStorage.set(SESSION_KEY, token ? { token, user } : null)
}
effects.startListening({ actionCreator: userChanged, effect: saveSession })
for (const actionCreator of [signedIn, signedOut]) {
  effects.startListening({
    actionCreator,
    effect: (_, { dispatch }) => {
      saveSession()
      dispatch(api.util.resetApiState()) // one account never sees another's cached data
      dispatch(shopApi.util.resetApiState())
    },
  })
}

// Keep the customer's cart across reloads, writing at most every 300 ms (fast "+ + +" taps write once).
effects.startListening({
  predicate: (action) => action.type.startsWith('shop/') || action.type === signedOut.type,
  effect: async (_, { cancelActiveListeners, delay, getState }) => {
    cancelActiveListeners()
    await delay(300)
    try { localStorage.setItem(SHOP_KEY, JSON.stringify((getState() as RootState).shop)) } catch { /* memory only */ }
  },
})

// Header "Live" pill: when did data last arrive, and is the server reachable?
effects.startListening({
  predicate: (a) => a.type === 'api/executeQuery/fulfilled',
  effect: (_, { dispatch }) => { dispatch(synced(Date.now())) },
})
effects.startListening({
  predicate: (a) => a.type === 'api/executeQuery/rejected' &&
    ['FETCH_ERROR', 'TIMEOUT_ERROR'].includes((a as { payload?: { status?: string } }).payload?.status ?? ''),
  effect: (_, { dispatch }) => { dispatch(wentOffline()) },
})

setupListeners(store.dispatch) // refetch when the tab regains focus or the network returns
