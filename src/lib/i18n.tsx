import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AR, VAL_AR } from './ar'
import { setFormatLang } from './format'

export type Lang = 'en' | 'ar'
type Vars = Record<string, string | number>
type Ctx = { lang: Lang; dir: 'ltr' | 'rtl'; setLang: (l: Lang) => void; t: (key: string, vars?: Vars) => string; tv: (value?: string | null) => string }

const Ctx = createContext<Ctx>({ lang: 'en', dir: 'ltr', setLang: () => {}, t: (k) => k, tv: (v) => v ?? '-' })
export const useI18n = () => useContext(Ctx)

const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : s)

function initialLang(): Lang {
  try {
    const s = localStorage.getItem('nuvora-lang')
    if (s === 'ar' || s === 'en') return s
  } catch {}
  return typeof navigator !== 'undefined' && /^ar/i.test(navigator.language) ? 'ar' : 'en'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  setFormatLang(lang) // formatters (numbers, dates, currency) follow the language
  const dir = lang === 'ar' ? 'rtl' : 'ltr'
  useEffect(() => {
    const h = document.documentElement
    h.lang = lang; h.dir = dir
    document.title = lang === 'ar' ? 'NUVORA — ذكاء الأعمال لمتجرك' : 'NUVORA — Business intelligence for your shop'
    try { localStorage.setItem('nuvora-lang', lang) } catch {}
  }, [lang, dir])
  const setLang = useCallback((l: Lang) => setLangState(l), [])
  const value = useMemo<Ctx>(() => ({
    lang, dir, setLang,
    t: (key, vars) => fill(lang === 'ar' ? AR[key] ?? key : key, vars),
    tv: (v) => (v == null || v === '' ? '-' : lang === 'ar' ? VAL_AR[v] ?? v : v),
  }), [lang, dir, setLang])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
