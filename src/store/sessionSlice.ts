import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { Session, User } from '../api/types'
import { tabStorage } from './storage'

export interface SessionState {
  token: string | null
  user: User | null
  notice: string | null
}

export const SESSION_KEY = 'retail-session'
const saved = tabStorage.get<Session>(SESSION_KEY)

const slice = createSlice({
  name: 'session',
  initialState: { token: saved?.token ?? null, user: saved?.user ?? null, notice: null } as SessionState,
  reducers: {
    signedIn: (_, { payload }: PayloadAction<Session>) => ({ ...payload, notice: null }),
    signedOut: (_, { payload }: PayloadAction<string | undefined>) => ({
      token: null, user: null, notice: payload ?? null,
    }),
    userChanged: (state, { payload }: PayloadAction<User>) => { state.user = payload },
  },
})

export const { signedIn, signedOut, userChanged } = slice.actions
export default slice.reducer
