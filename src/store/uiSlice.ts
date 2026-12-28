import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit'

export interface Toast { id: string; text: string; tone: 'success' | 'error' }
type Theme = 'light' | 'dark'

const slice = createSlice({
  name: 'ui',
  initialState: {
    live: true,
    offline: false,
    lastSync: null as number | null,
    theme: (globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') as Theme,
    toasts: [] as Toast[],
  },
  reducers: {
    liveToggled: (s) => { s.live = !s.live },
    themeToggled: (s) => { s.theme = s.theme === 'dark' ? 'light' : 'dark' },
    synced: (s, { payload }: PayloadAction<number>) => { s.lastSync = payload; s.offline = false },
    wentOffline: (s) => { s.offline = true },
    toastAdded: {
      prepare: (text: string, tone: Toast['tone'] = 'success') => ({ payload: { id: nanoid(), text, tone } }),
      reducer: (s, { payload }: PayloadAction<Toast>) => { s.toasts = [...s.toasts, payload].slice(-3) },
    },
    toastRemoved: (s, { payload }: PayloadAction<string>) => {
      s.toasts = s.toasts.filter((t) => t.id !== payload)
    },
  },
})

export const { liveToggled, themeToggled, synced, wentOffline, toastAdded, toastRemoved } = slice.actions
export default slice.reducer
