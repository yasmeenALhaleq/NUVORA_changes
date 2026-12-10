import { useMemo, useState } from 'react'
import { useApp } from '../lib/app-context'
import { dayKey, money, shortDay } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { neon } from '../lib/neon'
import type { Expense } from '../lib/types'
import { Button, Card, CardTitle, Chip, Empty, Field, IconButton, Input, Modal, PageHead, Select } from '../components/ui'
import { BarList, Progress } from '../components/charts'

const CATS = ['Rent', 'Marketing', 'Supplies', 'Software', 'Shipping', 'Materials', 'Other']
const METHODS = ['Card', 'Bank transfer', 'Cash']

export default function Expenses() {
  const { data, reload, cur, requireAuth } = useApp()
  const { t, tv } = useI18n()
  const [status, setStatus] = useState('all')
  const [edit, setEdit] = useState<Expense | 'new' | null>(null)
  const now = new Date()
  const monthStart = dayKey(new Date(now.getFullYear(), now.getMonth(), 1))
  const todayKey = dayKey(now)
  const month = data.expenses.filter((e) => e.spent_on >= monthStart && e.spent_on <= todayKey)
  const spent = month.reduce((s, e) => s + e.amount, 0)
  const budget = data.goals.find((g) => g.month === monthStart)?.expense_budget ?? 0
  const byCat = useMemo(() => { const m = new Map<string, number>(); for (const e of month) m.set(e.category ?? 'Other', (m.get(e.category ?? 'Other') ?? 0) + e.amount); return [...m].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value) }, [month])
  const rows = [...data.expenses].filter((e) => status === 'all' || e.status === status).sort((a, b) => b.spent_on.localeCompare(a.spent_on))
  const usage = budget ? (spent / budget) * 100 : 0
  async function remove(e: Expense) {
    if (requireAuth()) return
    if (!confirm(t('Delete the {vendor} entry? This can\'t be undone.', { vendor: e.vendor ?? t('expense') }))) return
    const { error } = await neon.from('expenses').delete().eq('id', e.id)
    if (error) alert(error.message); else await reload()
  }
  return (
    <>
      <PageHead title={t('Expenses')} sub={t('Track where your money goes')} right={<Button variant="primary" icon="plus" onClick={() => { if (!requireAuth()) setEdit('new') }}>{t('Add expense')}</Button>} />
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardTitle>{t('This month')}</CardTitle>
          <p className="tnum text-2xl font-semibold">{money(spent, cur, true)}{budget > 0 && <span className="text-sm font-normal text-tx2"> {t('of {x}', { x: money(budget, cur, true) })}</span>}</p>
          {budget > 0 ? <><div className="my-3"><Progress value={usage} tone={usage > 100 ? 'bad' : usage > 85 ? 'warn' : 'violet'} /></div><p className="text-sm text-tx2">{usage > 100 ? t('Over budget this month.') : t('{pct}% of the budget left.', { pct: (100 - usage).toFixed(0) })}</p></> : <p className="mt-2 text-sm text-tx2">{t('Set an expense budget from the Dashboard goal.')}</p>}
        </Card>
        <Card className="lg:col-span-2"><CardTitle>{t('By category')}</CardTitle>{byCat.length ? <BarList rows={byCat} fmt={(n) => money(n, cur, true)} /> : <Empty title={t('No expenses this month')} hint={t('Add one to see the category breakdown.')} />}</Card>
      </div>
      <Card className="!p-0 overflow-hidden">
        <div className="flex items-center justify-between border-b border-line p-4"><h2 className="text-[15px] font-semibold">{t('All expenses')}</h2><Select className="!w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t('Filter by status')}><option value="all">{t('All statuses')}</option><option value="paid">{t('Paid')}</option><option value="pending">{t('Pending')}</option></Select></div>
        {rows.length === 0 ? <Empty title={t('No expenses yet')} hint={t('Log rent, ads, shipping and supplies to see your real profit.')} /> : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead><tr className="border-b border-line text-start text-xs text-mute"><th className="px-4 py-3 text-start font-medium">{t('Date')}</th><th className="px-4 py-3 text-start font-medium">{t('Vendor')}</th><th className="px-4 py-3 text-start font-medium">{t('Category')}</th><th className="px-4 py-3 text-start font-medium">{t('Method')}</th><th className="px-4 py-3 text-end font-medium">{t('Amount')}</th><th className="px-4 py-3 text-start font-medium">{t('Status')}</th><th className="w-20 px-4 py-3"><span className="sr-only">{t('Actions')}</span></th></tr></thead>
              <tbody>{rows.map((e) => (
                <tr key={e.id} className="border-b border-line last:border-0 hover:bg-elev/50">
                  <td className="px-4 py-3 text-tx2">{shortDay(e.spent_on)}</td>
                  <td className="px-4 py-3 font-medium">{e.vendor ?? '-'}</td><td className="px-4 py-3 text-tx2">{tv(e.category)}</td><td className="px-4 py-3 text-tx2">{tv(e.method)}</td>
                  <td className="tnum px-4 py-3 text-end">{money(e.amount, cur)}</td>
                  <td className="px-4 py-3"><Chip tone={e.status === 'paid' ? 'ok' : 'warn'}>{e.status === 'paid' ? t('Paid') : t('Pending')}</Chip></td>
                  <td className="px-4 py-3"><div className="flex justify-end"><IconButton icon="edit" label={t('Edit expense')} onClick={() => { if (!requireAuth()) setEdit(e) }} /><IconButton icon="trash" label={t('Delete expense')} onClick={() => remove(e)} /></div></td>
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
  const { t, tv } = useI18n()
  const [f, setF] = useState({ spent_on: expense?.spent_on ?? dayKey(new Date()), vendor: expense?.vendor ?? '', category: expense?.category ?? 'Other', method: expense?.method ?? 'Card', amount: String(expense?.amount ?? ''), status: expense?.status ?? 'paid' })
  const [err, setErr] = useState('')
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }))
  async function save() {
    if (!f.vendor.trim()) return setErr(t('Add the vendor name.'))
    if (!(Number(f.amount) > 0)) return setErr(t('Enter an amount above zero.'))
    const row = { ...f, vendor: f.vendor.trim(), amount: Number(f.amount) }
    const { error } = expense ? await neon.from('expenses').update(row).eq('id', expense.id) : await neon.from('expenses').insert({ ...row, store_id: data.store.id })
    if (error) return setErr(error.message)
    await reload(); onClose()
  }
  return (
    <Modal title={expense ? t('Edit expense') : t('Add expense')} onClose={onClose}>
      <div className="space-y-4">
        <Field label={t('Vendor')}><Input value={f.vendor} onChange={(e) => set('vendor', e.target.value)} autoFocus /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('Amount ({cur})', { cur: tv(cur) })}><Input type="number" min="0" step="0.01" value={f.amount} onChange={(e) => set('amount', e.target.value)} /></Field>
          <Field label={t('Date')}><Input type="date" value={f.spent_on} onChange={(e) => set('spent_on', e.target.value)} /></Field>
          <Field label={t('Category')}><Select value={f.category} onChange={(e) => set('category', e.target.value)}>{CATS.map((c) => <option key={c} value={c}>{tv(c)}</option>)}</Select></Field>
          <Field label={t('Method')}><Select value={f.method} onChange={(e) => set('method', e.target.value)}>{METHODS.map((c) => <option key={c} value={c}>{tv(c)}</option>)}</Select></Field>
          <Field label={t('Status')}><Select value={f.status} onChange={(e) => set('status', e.target.value)}><option value="paid">{t('Paid')}</option><option value="pending">{t('Pending')}</option></Select></Field>
        </div>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}
        <Button variant="primary" className="w-full" onClick={save}>{t('Save expense')}</Button>
      </div>
    </Modal>
  )
}
