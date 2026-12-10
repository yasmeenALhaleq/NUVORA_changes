import { createContext, useContext } from 'react'
import type { AppData } from './types'

// guest: browsing the built-in sample shop without an account.
// requireAuth(): in guest mode opens the sign-in screen and returns true, so callers stop: `if (requireAuth()) return`.
export type AppCtx = { data: AppData; reload: () => Promise<void>; cur: string; guest: boolean; requireAuth: () => boolean }
export const AppContext = createContext<AppCtx | null>(null)
export const useApp = () => {
  const c = useContext(AppContext)
  if (!c) throw new Error('AppContext missing')
  return c
}
