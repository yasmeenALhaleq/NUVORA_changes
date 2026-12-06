import { useMemo, useState } from 'react'
import { useApp } from '../lib/app-context'
import { compute } from '../lib/metrics'
import { int, money } from '../lib/format'
import { Card, CardTitle, Empty, PageHead, Segmented } from '../components/ui'
import { BarList, Donut } from '../components/charts'

export default function Analytics() {
  const { data, cur } = useApp()
  const [days, setDays] = useState(30)
  const m = useMemo(() => compute(data, days), [data, days])
  const f = (n: number) => money(n, cur, true)
  const fu = m.funnel
  const steps = [
    { name: 'Visitors', v: fu.visitors }, { name: 'Product views', v: fu.views }, { name: 'Added to cart', v: fu.cart },
    { name: 'Checkout', v: fu.checkout }, { name: 'Orders', v: fu.orders },
  ]
  const conv = fu.visitors ? (fu.orders / fu.visitors) * 100 : 0
  if (!data.orders.length) return (<><PageHead title="Analytics" /><Card><Empty title="Nothing to analyse yet" hint="Once you have orders, you'll see traffic, conversion and where your sales come from." /></Card></>)
  return (
    <>
      <PageHead title="Analytics" sub={`Conversion rate ${conv.toFixed(2)}% · last ${days} days`} right={<Segmented value={days} onChange={setDays} options={[{ v: 7, label: '7d' }, { v: 30, label: '30d' }, { v: 90, label: '90d' }]} />} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Conversion funnel</CardTitle>
          <ul className="space-y-3">
            {steps.map((s, i) => (
              <li key={s.name}>
                <div className="mb-1 flex justify-between text-sm"><span className="text-tx2">{s.name}</span><span className="tnum font-medium">{int(s.v)}{i > 0 && steps[i - 1].v ? <span className="ml-2 text-xs text-mute">{((s.v / steps[i - 1].v) * 100).toFixed(0)}%</span> : null}</span></div>
                <div className="h-2.5 rounded-full bg-elev"><div className="h-2.5 rounded-full bg-violet" style={{ width: `${steps[0].v ? (s.v / steps[0].v) * 100 : 0}%`, opacity: 1 - i * 0.14 }} /></div>
              </li>
            ))}
          </ul>
        </Card>
        <Card><CardTitle>Revenue by channel</CardTitle><Donut data={m.channels} center={f(m.cur.revenue)} /></Card>
        <Card><CardTitle>Revenue by region</CardTitle><BarList rows={m.regions} fmt={f} /></Card>
        <Card><CardTitle>Revenue by device</CardTitle><BarList rows={m.devices} fmt={f} /></Card>
      </div>
    </>
  )
}
