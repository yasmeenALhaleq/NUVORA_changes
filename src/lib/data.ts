import { neon } from './neon'
import type { AppData, Store } from './types'
import { num } from './format'

type Filter = { column: string; value: string | string[] }

async function all<T>(table: string, cols: string, order?: string, filters: Filter[] = []): Promise<T[]> {
  const out: T[] = []
  const page = 1000
  for (let from = 0; ; from += page) {
    let q: any = neon.from(table).select(cols)
    for (const filter of filters) {
      q = Array.isArray(filter.value)
        ? q.in(filter.column, filter.value)
        : q.eq(filter.column, filter.value)
    }
    if (order) q = q.order(order, { ascending: false })
    const { data, error } = await q.range(from, from + page - 1)
    if (error) throw new Error(error.message)
    out.push(...((data ?? []) as T[]))
    if (!data || data.length < page) break
  }
  return out
}

export async function ensureStore(name: string): Promise<Store> {
  // RLS scopes this query to the signed-in owner; keep the browser query owner-agnostic.
  const found = await neon.from('stores').select('id,name,currency,is_demo').limit(1)
  if (found.error) throw new Error(found.error.message)
  if (found.data && found.data[0]) return found.data[0] as Store
  const ins = await neon.from('stores').insert({ name }).select('id,name,currency,is_demo').single()
  if (ins.error) throw new Error(ins.error.message)
  return ins.data as Store
}

export async function loadAll(store: Store): Promise<AppData> {
  // Explicit store filters are defense-in-depth; database RLS remains the security boundary.
  const [products, orders, expenses, traffic, goals, customers] = await Promise.all([
    all<any>('products', '*', 'created_at', [{ column: 'store_id', value: store.id }]),
    all<any>('orders', 'id,customer_id,channel,device,region,total,refunded,ordered_at', 'ordered_at', [{ column: 'store_id', value: store.id }]),
    all<any>('expenses', 'id,spent_on,vendor,category,method,amount,status', 'spent_on', [{ column: 'store_id', value: store.id }]),
    all<any>('daily_traffic', 'day,visitors,product_views,added_to_cart,checkouts', 'day', [{ column: 'store_id', value: store.id }]),
    all<any>('monthly_goals', 'month,revenue_target,expense_budget', 'month', [{ column: 'store_id', value: store.id }]),
    all<any>('customers', 'id,name,email', undefined, [{ column: 'store_id', value: store.id }]),
  ])

  // order_items are scoped through their parent orders by RLS. Also constrain them to
  // this store's order IDs so this loader never depends on an unfiltered child-table read.
  const orderIds = orders.map((order) => String(order.id))
  const itemChunks: string[][] = []
  for (let i = 0; i < orderIds.length; i += 100) itemChunks.push(orderIds.slice(i, i + 100))
  const itemGroups = await Promise.all(itemChunks.map((ids) =>
    all<any>('order_items', 'order_id,product_id,quantity,unit_price', undefined, [{ column: 'order_id', value: ids }])
  ))
  const items = itemGroups.flat()

  const n = (r: any, keys: string[]) => { for (const k of keys) r[k] = num(r[k]); return r }
  return {
    store,
    products: products.map((r) => n(r, ['price', 'cost', 'stock', 'low_stock_threshold'])),
    orders: orders.map((r) => n(r, ['total'])),
    items: items.map((r) => n(r, ['quantity', 'unit_price'])),
    expenses: expenses.map((r) => n(r, ['amount'])),
    traffic: traffic.map((r) => n(r, ['visitors', 'product_views', 'added_to_cart', 'checkouts'])),
    goals: goals.map((r) => n(r, ['revenue_target', 'expense_budget'])),
    customers,
  }
}

export const seedDemo = () => neon.rpc('seed_demo_data')
export async function clearDemo(storeId: string) {
  const { error } = await neon.from('stores').delete().eq('id', storeId)
  if (error) throw new Error(error.message)
}
