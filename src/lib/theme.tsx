import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

type Mode = 'dark' | 'light'
const Ctx = createContext<{ mode: Mode; toggle: () => void }>({ mode: 'dark', toggle: () => {} })
export const useTheme = () => useContext(Ctx)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>(() => {
    try { const s = localStorage.getItem('nuvora-theme'); if (s === 'light' || s === 'dark') return s } catch {}
    return 'dark'
  })
  useEffect(() => {
    document.documentElement.classList.toggle('light', mode === 'light')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'light' ? '#ffffff' : '#161b26')
    try { localStorage.setItem('nuvora-theme', mode) } catch {}
  }, [mode])
  return <Ctx.Provider value={{ mode, toggle: () => setMode((m) => (m === 'dark' ? 'light' : 'dark')) }}>{children}</Ctx.Provider>
}
