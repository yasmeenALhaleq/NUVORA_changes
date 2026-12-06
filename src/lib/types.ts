export type Store = { id: string; name: string; currency: string; is_demo: boolean }
export type Product = {
  id: string; store_id: string; sku: string | null; name: string; category: string | null
  price: number; cost: number; stock: number; low_stock_threshold: number; is_draft: boolean
}
export type Order = {
  id: string; customer_id: string | null; channel: string | null; device: string | null
  region: string | null; total: number; refunded: boolean; ordered_at: string
}
export type OrderItem = { order_id: string; product_id: string | null; quantity: number; unit_price: number }
export type Expense = {
  id: string; spent_on: string; vendor: string | null; category: string | null
  method: string | null; amount: number; status: string
}
export type Traffic = { day: string; visitors: number; product_views: number; added_to_cart: number; checkouts: number }
export type Goal = { month: string; revenue_target: number; expense_budget: number }
export type Customer = { id: string; name: string; email: string | null }
export type AppData = {
  store: Store; products: Product[]; orders: Order[]; items: OrderItem[]
  expenses: Expense[]; traffic: Traffic[]; goals: Goal[]; customers: Customer[]
}
export type Route = 'dashboard' | 'analytics' | 'products' | 'expenses'
