import type { AppData } from './types'
import { dayKey } from './format'

const sod = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

export type Totals = { revenue: number; orders: number; aov: number; expenses: number; cogs: number; profit: number }

export function compute(data: AppData, days: number) {
  const today = sod(new Date())
  const todayKey = dayKey(today)
  const curStart = addDays(today, -(days - 1))
  const prevStart = addDays(curStart, -days)
  const costOf = new Map(data.products.map((p) => [p.id, p.cost]))
  const cogsByOrder = new Map<string, number>()
  for (const it of data.items) cogsByOrder.set(it.order_id, (cogsByOrder.get(it.order_id) ?? 0) + it.quantity * (costOf.get(it.product_id ?? '') ?? 0))

  const inRange = (iso: string, a: Date, b: Date) => { const t = new Date(iso).getTime(); return t >= a.getTime() && t < b.getTime() }
  const end = addDays(today, 1)
  const orders = data.orders.filter((o) => !o.refunded)
  const cur = orders.filter((o) => inRange(o.ordered_at, curStart, end))
  const prev = orders.filter((o) => inRange(o.ordered_at, prevStart, curStart))
  const exp = (a: Date, b: Date) => data.expenses.filter((e) => inRange(e.spent_on + 'T12:00:00', a, b)).reduce((s, e) => s + e.amount, 0)
  const totals = (os: typeof cur, a: Date, b: Date): Totals => {
    const revenue = os.reduce((s, o) => s + o.total, 0)
    const cogs = os.reduce((s, o) => s + (cogsByOrder.get(o.id) ?? 0), 0)
    const expenses = exp(a, b)
    return { revenue, orders: os.length, aov: os.length ? revenue / os.length : 0, expenses, cogs, profit: revenue - cogs - expenses }
  }
  const series = (os: typeof cur, start: Date) => {
    const arr = Array<number>(days).fill(0)
    const idx = new Map(Array.from({ length: days }, (_, i) => [dayKey(addDays(start, i)), i]))
    for (const o of os) { const i = idx.get(dayKey(new Date(o.ordered_at))); if (i !== undefined) arr[i] += o.total }
    return arr
  }
  // Use local calendar keys rather than UTC ISO timestamps to avoid day shifts in charts.
  const labels = Array.from({ length: days }, (_, i) => dayKey(addDays(curStart, i)))

  const group = (key: 'channel' | 'region' | 'device') => {
    const m = new Map<string, number>()
    for (const o of cur) m.set(o[key] ?? 'Other', (m.get(o[key] ?? 'Other') ?? 0) + o.total)
    return [...m].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  }
  const curIds = new Set(cur.map((o) => o.id))
  const byProduct = new Map<string, { units: number; revenue: number }>()
  for (const it of data.items) {
    if (!curIds.has(it.order_id) || !it.product_id) continue
    const r = byProduct.get(it.product_id) ?? { units: 0, revenue: 0 }
    r.units += it.quantity; r.revenue += it.quantity * it.unit_price
    byProduct.set(it.product_id, r)
  }
  const nameOf = new Map(data.products.map((p) => [p.id, p.name]))
  const top = [...byProduct].map(([id, v]) => ({ id, name: nameOf.get(id) ?? null, ...v })).sort((a, b) => b.revenue - a.revenue)

  // Exclude future-dated traffic rows from the selected period.
  const trafficIn = data.traffic.filter((t) => t.day >= dayKey(curStart) && t.day <= todayKey)
  const funnel = {
    visitors: trafficIn.reduce((s, t) => s + t.visitors, 0),
    views: trafficIn.reduce((s, t) => s + t.product_views, 0),
    cart: trafficIn.reduce((s, t) => s + t.added_to_cart, 0),
    checkout: trafficIn.reduce((s, t) => s + t.checkouts, 0),
    orders: cur.length,
  }
  const monthKey = dayKey(new Date(today.getFullYear(), today.getMonth(), 1))
  const goal = data.goals.find((g) => g.month === monthKey)
  const monthRevenue = orders.filter((o) => new Date(o.ordered_at) >= new Date(today.getFullYear(), today.getMonth(), 1)).reduce((s, o) => s + o.total, 0)

  return {
    days, cur: totals(cur, curStart, end), prev: totals(prev, prevStart, curStart),
    curSeries: series(cur, curStart), prevSeries: series(prev, prevStart), labels,
    channels: group('channel'), regions: group('region'), devices: group('device'), top, funnel,
    goal, monthRevenue, monthKey,
    recent: [...data.orders].sort((a, b) => b.ordered_at.localeCompare(a.ordered_at)).slice(0, 6),
  }
}
export type Metrics = ReturnType<typeof compute>
