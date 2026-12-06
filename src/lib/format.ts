export const money = (n: number, cur = 'JD', compact = false) => {
  const abs = Math.abs(n)
  if (compact && abs >= 1000) return `${n < 0 ? '-' : ''}${cur} ${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`
  return `${n < 0 ? '-' : ''}${cur} ${abs.toLocaleString('en-US', { minimumFractionDigits: abs % 1 ? 2 : 0, maximumFractionDigits: 2 })}`
}
export const int = (n: number) => Math.round(n).toLocaleString('en-US')
export const pct = (n: number, d = 1) => `${n.toFixed(d)}%`
export const delta = (cur: number, prev: number) => (prev === 0 ? (cur === 0 ? 0 : 100) : ((cur - prev) / Math.abs(prev)) * 100)
export const dayKey = (d: Date) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return z.toISOString().slice(0, 10)
}
export const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
export const num = (v: unknown) => (typeof v === 'number' ? v : Number(v) || 0)
