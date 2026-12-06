type L = 'en' | 'ar'
let LANG: L = 'en'
export const setFormatLang = (l: L) => { LANG = l }
// Arabic text with Western digits (0-9), the usual choice for business apps in Jordan.
export const localeTag = () => (LANG === 'ar' ? 'ar-JO-u-nu-latn' : 'en-US')
const curLabel = (c: string) => (LANG === 'ar' && (c === 'JOD' || c === 'JD') ? 'د.أ' : c)

export const money = (n: number, cur = 'JOD', compact = false) => {
  const abs = Math.abs(n)
  const sign = n < 0 ? '-' : ''
  const c = curLabel(cur)
  if (compact && abs >= 1000) {
    const v = (abs / 1000).toFixed(abs >= 10000 ? 0 : 1)
    return LANG === 'ar' ? `${sign}${v} ألف ${c}` : `${sign}${c} ${v}k`
  }
  const num = abs.toLocaleString('en-US', { minimumFractionDigits: abs % 1 ? 2 : 0, maximumFractionDigits: 2 })
  return LANG === 'ar' ? `${sign}${num} ${c}` : `${sign}${c} ${num}`
}
export const int = (n: number) => Math.round(n).toLocaleString('en-US')
export const pct = (n: number, d = 1) => `${n.toFixed(d)}%`
export const delta = (cur: number, prev: number) => (prev === 0 ? (cur === 0 ? 0 : 100) : ((cur - prev) / Math.abs(prev)) * 100)
export const dayKey = (d: Date) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return z.toISOString().slice(0, 10)
}
export const shortDate = (iso: string) => new Date(iso).toLocaleDateString(localeTag(), { month: 'short', day: 'numeric' })
export const shortDay = (day: string) => new Date(day + 'T12:00:00').toLocaleDateString(localeTag(), { month: 'short', day: 'numeric' })
export const clock = (d: Date) => d.toLocaleTimeString(localeTag(), { hour: 'numeric', minute: '2-digit' })
export const num = (v: unknown) => (typeof v === 'number' ? v : Number(v) || 0)
