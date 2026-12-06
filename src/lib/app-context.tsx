import { createContext, useContext } from 'react'
import type { AppData } from './types'

export type AppCtx = { data: AppData; reload: () => Promise<void>; cur: string }
export const AppContext = createContext<AppCtx | null>(null)
export const useApp = () => {
  const c = useContext(AppContext)
  if (!c) throw new Error('AppContext missing')
  return c
}
