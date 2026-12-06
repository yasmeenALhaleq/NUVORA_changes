import { useMemo, useState } from 'react'
import { useApp } from '../lib/app-context'
import { compute } from '../lib/metrics'
import { delta, int, money, shortDate } from '../lib/format'
import { neon } from '../lib/neon'
import { Button, Card, CardTitle, Chip, Delta, Empty, Field, Input, Modal, PageHead, Segmented } from '../components/ui'
import { Donut, LineChart, Progress } from '../components/charts'
import { seedDemo } from '../lib/data'

function Kpi({ label, value, d, invert }: { label: string; value: string; d: number; invert?: boolean }) {
  return (
    <Card className="!p-4 md:!p-5">
      <p className="text-sm text-tx2">{label}</p>
      <p className="tnum mt-2 text-[26px] font-semibold leading-none tracking-tight">{value}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1"><Delta value={invert ? -d : d} /><span className="text-xs text-mute">vs prev. period</span></div>
    </Card>
  )
}

export default function Dashboard() {
  const { data, reload, cur } = useApp()
  const [days, setDays] = useState(30)
  const [goalOpen, setGoalOpen] = useState(false)
  const m = useMemo(() => compute(data, days), [data, days])
  const f = (n: number) => money(n, cur)
  const empty = data.orders.length === 0

  if (empty) {
    return (
      <>
        <PageHead title="Dashboard" sub={`Welcome to ${data.store.name}`} />
        <Card><Empty title="No orders yet" hint="Add your products and orders, or load a clearly labelled demo shop to see how NUVORA looks with real-feeling numbers." action={<Button variant="primary" onClick={async () => { await seedDemo(); await reload() }}>Load demo data</Button>} /></Card>
      </>
    )
  }
  const goal = m.goal
  const goalPct = goal && goal.revenue_target ? (m.monthRevenue / goal.revenue_target) * 100 : 0
  return (
    <>
      <PageHead title="Dashboard" sub={`${data.store.name} · last ${days} days`} right={<Segmented value={days} onChange={setDays} options={[{ v: 7, label: '7d' }, { v: 30, label: '30d' }, { v: 90, label: '90d' }]} />} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Kpi label="Revenue" value={money(m.cur.revenue, cur, true)} d={delta(m.cur.revenue, m.prev.revenue)} />
        <Kpi label="Net profit" value={money(m.cur.profit, cur, true)} d={delta(m.cur.profit, m.prev.profit)} />
        <Kpi label="Orders" value={int(m.cur.orders)} d={delta(m.cur.orders, m.prev.orders)} />
        <Kpi label="Avg. order value" value={money(m.cur.aov, cur)} d={delta(m.cur.aov, m.prev.aov)} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle right={<span className="flex items-center gap-3 text-xs text-tx2"><i className="h-0.5 w-4 bg-violet" />This period<i className="h-0.5 w-4 border-t border-dashed border-neutral" />Previous</span>}>Revenue</CardTitle>
          <LineChart cur={m.curSeries} prev={m.prevSeries} labels={m.labels} fmt={f} />
        </Card>
        <Card>
          <CardTitle>Sales by channel</CardTitle>
          <Donut data={m.channels} center={money(m.cur.revenue, cur, true)} />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardTitle right={<Button className="!h-8 !px-3 text-xs" onClick={() => setGoalOpen(true)}>{goal ? 'Edit' : 'Set goal'}</Button>}>Monthly goal</CardTitle>
          {goal && goal.revenue_target > 0 ? (
            <div>
              <p className="tnum text-2xl font-semibold">{money(m.monthRevenue, cur, true)} <span className="text-sm font-normal text-tx2">of {money(goal.revenue_target, cur, true)}</span></p>
              <div className="my-3"><Progress value={goalPct} /></div>
              <p className="text-sm text-tx2">{goalPct >= 100 ? 'Goal reached this month.' : `${(100 - goalPct).toFixed(0)}% left to reach your revenue goal.`}</p>
            </div>
          ) : <Empty title="No goal for this month" hint="Set a revenue target to track your progress." />}
        </Card>
        <Card>
          <CardTitle>Top products</CardTitle>
          <ul className="divide-y divide-line">
            {m.top.slice(0, 5).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="truncate">{p.name}</span>
                <span className="tnum shrink-0 text-tx2">{p.units} sold · <span className="font-medium text-tx">{money(p.revenue, cur, true)}</span></span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardTitle>Recent orders</CardTitle>
          <ul className="divide-y divide-line">
            {m.recent.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="text-tx2">{shortDate(o.ordered_at)} · {o.region ?? '-'}</span>
                <span className="flex items-center gap-2">{o.refunded && <Chip tone="warn">Refunded</Chip>}<span className="tnum font-medium">{f(o.total)}</span></span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {goalOpen && <GoalModal onClose={() => setGoalOpen(false)} />}
    </>
  )
}

function GoalModal({ onClose }: { onClose: () => void }) {
  const { data, reload, cur } = useApp()
  const month = new Date().toISOString().slice(0, 7) + '-01'
  const g = data.goals.find((x) => x.month === month)
  const [rev, setRev] = useState(String(g?.revenue_target ?? ''))
  const [bud, setBud] = useState(String(g?.expense_budget ?? ''))
  const [err, setErr] = useState('')
  async function save() {
    const { error } = await neon.from('monthly_goals').upsert({ store_id: data.store.id, month, revenue_target: Number(rev) || 0, expense_budget: Number(bud) || 0 })
    if (error) return setErr(error.message)
    await reload(); onClose()
  }
  return (
    <Modal title="Monthly goal" onClose={onClose}>
      <div className="space-y-4">
        <Field label={`Revenue target (${cur})`}><Input type="number" min="0" value={rev} onChange={(e) => setRev(e.target.value)} /></Field>
        <Field label={`Expense budget (${cur})`}><Input type="number" min="0" value={bud} onChange={(e) => setBud(e.target.value)} /></Field>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}
        <Button variant="primary" className="w-full" onClick={save}>Save goal</Button>
      </div>
    </Modal>
  )
}
