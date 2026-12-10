import type { AppData, Expense, Order, OrderItem, Product, Traffic } from './types'
import { dayKey } from './format'

// Built-in sample shop shown to visitors who are not signed in. It lives only in the browser:
// nothing here is read from or written to the database.
function rng(seed: number) {
  let s = seed >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
}

export function buildGuestData(): AppData {
  const r = rng(20261210)
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const today = new Date()
  const dayAgo = (n: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - n)
  const storeId = 'guest-store'

  const base: [string, string, number, number, number][] = [
    ['Olive oil soap', 'Soap', 4.5, 1.6, 140], ['Lavender candle', 'Candles', 9, 3.2, 85], ['Ceramic mug', 'Home', 12, 5, 60],
    ['Linen tote bag', 'Bags', 15, 6, 45], ['Beeswax wrap set', 'Home', 11, 4, 5], ['Rose body butter', 'Skincare', 14, 5.5, 70],
    ['Cedar diffuser', 'Home', 22, 9, 0], ['Gift box', 'Gifts', 28, 12, 25],
  ]
  const products: Product[] = base.map(([name, category, price, cost, stock], i) => ({
    id: `guest-p${i}`, store_id: storeId, sku: `SKU-${100 + i}`, name, category, price, cost, stock, low_stock_threshold: 10, is_draft: i === 7,
  }))
  const customers = ['Lina', 'Omar', 'Sara', 'Khaled', 'Dana', 'Yousef', 'Rana', 'Hadi', 'Maya', 'Tariq'].map((name, i) => ({ id: `guest-c${i}`, name, email: null }))

  const channels = ['Organic search', 'Direct', 'Social', 'Email', 'Paid ads']
  const devices = ['Mobile', 'Mobile', 'Desktop', 'Tablet']
  const regions = ['Amman', 'Amman', 'Irbid', 'Zarqa', 'Aqaba', 'Salt']
  const orders: Order[] = []
  const items: OrderItem[] = []
  for (let d = 59; d >= 0; d--) {
    const n = 1 + Math.floor(r() * 4) + (d < 30 ? 1 : 0)
    for (let k = 0; k < n; k++) {
      const id = `guest-o${d}-${k}`
      const lines = 1 + Math.floor(r() * 2)
      let total = 0
      for (let l = 0; l < lines; l++) {
        const p = pick(products.filter((x) => !x.is_draft))
        const quantity = 1 + Math.floor(r() * 3)
        items.push({ order_id: id, product_id: p.id, quantity, unit_price: p.price })
        total += quantity * p.price
      }
      const at = dayAgo(d); at.setHours(9 + Math.floor(r() * 11), Math.floor(r() * 60))
      orders.push({ id, customer_id: pick(customers).id, channel: pick(channels), device: pick(devices), region: pick(regions), total, refunded: r() < 0.03, ordered_at: at.toISOString() })
    }
  }

  const vendors: [string, string, string, number][] = [
    ['Studio rent', 'Rent', 'Bank transfer', 350], ['Social ads', 'Marketing', 'Card', 120], ['Packaging', 'Supplies', 'Cash', 60],
    ['Shop software', 'Software', 'Card', 25], ['Courier', 'Shipping', 'Cash', 45], ['Raw materials', 'Materials', 'Bank transfer', 210],
  ]
  const expenses: Expense[] = []
  for (let m = 0; m < 2; m++) vendors.forEach(([vendor, category, method, amount], i) => {
    const date = new Date(today.getFullYear(), today.getMonth() - m, 1 + i * 3)
    if (date > today) return
    expenses.push({ id: `guest-e${m}-${i}`, spent_on: dayKey(date), vendor, category, method, amount, status: m === 0 && i > 3 ? 'pending' : 'paid' })
  })

  const traffic: Traffic[] = []
  for (let d = 59; d >= 0; d--) {
    const visitors = 120 + Math.floor(r() * 120)
    const product_views = Math.floor(visitors * (0.55 + r() * 0.1))
    const added_to_cart = Math.floor(product_views * (0.18 + r() * 0.06))
    traffic.push({ day: dayKey(dayAgo(d)), visitors, product_views, added_to_cart, checkouts: Math.floor(added_to_cart * (0.5 + r() * 0.1)) })
  }

  const month = dayKey(new Date(today.getFullYear(), today.getMonth(), 1))
  return {
    store: { id: storeId, name: 'NUVORA sample shop', currency: 'JOD', is_demo: true },
    products, orders, items, expenses, traffic, customers,
    goals: [{ month, revenue_target: 2500, expense_budget: 900 }],
  }
}
