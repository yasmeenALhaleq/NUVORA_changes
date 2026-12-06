import { useMemo, useState } from 'react'
import { useApp } from '../lib/app-context'
import { money } from '../lib/format'
import { neon } from '../lib/neon'
import type { Expense } from '../lib/types'
import { Button, Card, CardTitle, Chip, Empty, Field, IconButton, Input, Modal, PageHead, Select } from '../components/ui'
import { BarList, Progress } from '../components/charts'

const CATS = ['Rent', 'Marketing', 'Supplies', 'Software', 'Shipping', 'Materials', 'Other']
const METHODS = ['Card', 'Bank transfer', 'Cash']

export default function Expenses() {
  const { data, reload, cur } = useApp()
  const [status, setStatus] = useState('all')
  const [edit, setEdit] = useState<Expense | 'new' | null>(null)
  const monthStart = new Date().toISOString().slice(0, 7) + '-01'
  const month = data.expenses.filter((e) => e.spent_on >= monthStart)
  const spent = month.reduce((s, e) => s + e.amount, 0)
  const budget = data.goals.find((g) => g.month === monthStart)?.expense_budget ?? 0
  const byCat = useMemo(() => { const m = new Map<string, number>(); for (const e of month) m.set(e.category ?? 'Other', (m.get(e.category ?? 'Other') ?? 0) + e.amount); return [...m].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value) }, [month])
  const rows = [...data.expenses].filter((e) => status === 'all' || e.status === status).sort((a, b) => b.spent_on.localeCompare(a.spent_on))
  const usage = budget ? (spent / budget) * 100 : 0
  async function remove(e: Expense) {
    if (!confirm(`Delete the ${e.vendor ?? 'expense'} entry? This can't be undone.`)) return
    const { error } = await neon.from('expenses').delete().eq('id', e.id)
    if (error) alert(error.message); else await reload()
  }
  return (
    <>
      <PageHead title="Expenses" sub="Track where your money goes" right={<Button variant="primary" icon="plus" onClick={() => setEdit('new')}>Add expense</Button>} />
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardTitle>This month</CardTitle>
          <p className="tnum text-2xl font-semibold">{money(spent, cur, true)}{budget > 0 && <span className="text-sm font-normal text-tx2"> of {money(budget, cur, true)}</span>}</p>
          {budget > 0 ? <><div className="my-3"><Progress value={usage} tone={usage > 100 ? 'bad' : usage > 85 ? 'warn' : 'violet'} /></div><p className="text-sm text-tx2">{usage > 100 ? 'Over budget this month.' : `${(100 - usage).toFixed(0)}% of the budget left.`}</p></> : <p className="mt-2 text-sm text-tx2">Set an expense budget from the Dashboard goal.</p>}
        </Card>
        <Card className="lg:col-span-2"><CardTitle>By category</CardTitle>{byCat.length ? <BarList rows={byCat} fmt={(n) => money(n, cur, true)} /> : <Empty title="No expenses this month" hint="Add one to see the category breakdown." />}</Card>
      </div>
      <Card className="!p-0 overflow-hidden">
        <div className="flex items-center justify-between border-b border-line p-4"><h2 className="text-[15px] font-semibold">All expenses</h2><Select className="!w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status"><option value="all">All statuses</option><option value="paid">Paid</option><option value="pending">Pending</option></Select></div>
        {rows.length === 0 ? <Empty title="No expenses yet" hint="Log rent, ads, shipping and supplies to see your real profit." /> : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead><tr className="border-b border-line text-left text-xs text-mute"><th className="px-4 py-3 font-medium">Date</th><th className="px-4 py-3 font-medium">Vendor</th><th className="px-4 py-3 font-medium">Category</th><th className="px-4 py-3 font-medium">Method</th><th className="px-4 py-3 text-right font-medium">Amount</th><th className="px-4 py-3 font-medium">Status</th><th className="w-20 px-4 py-3"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>{rows.map((e) => (
                <tr key={e.id} className="border-b border-line last:border-0 hover:bg-elev/50">
                  <td className="px-4 py-3 text-tx2">{new Date(e.spent_on + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td>
                  <td className="px-4 py-3 font-medium">{e.vendor ?? '-'}</td><td className="px-4 py-3 text-tx2">{e.category ?? '-'}</td><td className="px-4 py-3 text-tx2">{e.method ?? '-'}</td>
                  <td className="tnum px-4 py-3 text-right">{money(e.amount, cur)}</td>
                  <td className="px-4 py-3"><Chip tone={e.status === 'paid' ? 'ok' : 'warn'}>{e.status === 'paid' ? 'Paid' : 'Pending'}</Chip></td>
                  <td className="px-4 py-3"><div className="flex justify-end"><IconButton icon="edit" label="Edit expense" onClick={() => setEdit(e)} /><IconButton icon="trash" label="Delete expense" onClick={() => remove(e)} /></div></td>
                </tr>))}</tbody>
            </table>
          </div>
        )}
      </Card>
      {edit && <ExpenseModal expense={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </>
  )
}

function ExpenseModal({ expense, onClose }: { expense: Expense | null; onClose: () => void }) {
  const { data, reload, cur } = useApp()
  const [f, setF] = useState({ spent_on: expense?.spent_on ?? new Date().toISOString().slice(0, 10), vendor: expense?.vendor ?? '', category: expense?.category ?? 'Other', method: expense?.method ?? 'Card', amount: String(expense?.amount ?? ''), status: expense?.status ?? 'paid' })
  const [err, setErr] = useState('')
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }))
  async function save() {
    if (!f.vendor.trim()) return setErr('Add the vendor name.')
    if (!(Number(f.amount) > 0)) return setErr('Enter an amount above zero.')
    const row = { ...f, vendor: f.vendor.trim(), amount: Number(f.amount) }
    const { error } = expense ? await neon.from('expenses').update(row).eq('id', expense.id) : await neon.from('expenses').insert({ ...row, store_id: data.store.id })
    if (error) return setErr(error.message)
    await reload(); onClose()
  }
  return (
    <Modal title={expense ? 'Edit expense' : 'Add expense'} onClose={onClose}>
      <div className="space-y-4">
        <Field label="Vendor"><Input value={f.vendor} onChange={(e) => set('vendor', e.target.value)} autoFocus /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={`Amount (${cur})`}><Input type="number" min="0" step="0.01" value={f.amount} onChange={(e) => set('amount', e.target.value)} /></Field>
          <Field label="Date"><Input type="date" value={f.spent_on} onChange={(e) => set('spent_on', e.target.value)} /></Field>
          <Field label="Category"><Select value={f.category} onChange={(e) => set('category', e.target.value)}>{CATS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Method"><Select value={f.method} onChange={(e) => set('method', e.target.value)}>{METHODS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Status"><Select value={f.status} onChange={(e) => set('status', e.target.value)}><option value="paid">Paid</option><option value="pending">Pending</option></Select></Field>
        </div>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}
        <Button variant="primary" className="w-full" onClick={save}>Save expense</Button>
      </div>
    </Modal>
  )
}
