import { useState } from 'react'
import { shortDate } from '../lib/format'
import { useI18n } from '../lib/i18n'

export function LineChart({ cur, prev, labels, fmt }: { cur: number[]; prev: number[]; labels: string[]; fmt: (n: number) => string }) {
  const { t } = useI18n()
  const [hover, setHover] = useState<number | null>(null)
  const W = 640, H = 220, pl = 8, pr = 8, pt = 12, pb = 24
  const max = Math.max(1, ...cur, ...prev) * 1.1
  const x = (i: number) => pl + (i * (W - pl - pr)) / Math.max(1, cur.length - 1)
  const y = (v: number) => pt + (1 - v / max) * (H - pt - pb)
  const path = (a: number[]) => a.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('')
  const area = `${path(cur)}L${x(cur.length - 1)} ${H - pb}L${x(0)} ${H - pb}Z`
  const ticks = [0, 0.5, 1].map((t) => t * max / 1.1)
  return (
    <div className="relative" dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('Revenue over time')} onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const i = Math.round(((e.clientX - r.left) / r.width * W - pl) / ((W - pl - pr) / Math.max(1, cur.length - 1))); setHover(Math.min(cur.length - 1, Math.max(0, i))) }}>
        <defs><linearGradient id="lg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--c-violet)" stopOpacity=".28" /><stop offset="1" stopColor="var(--c-violet)" stopOpacity="0" /></linearGradient></defs>
        {ticks.map((t) => <line key={t} x1={pl} x2={W - pr} y1={y(t)} y2={y(t)} stroke="var(--c-line)" strokeDasharray="3 5" />)}
        <path d={path(prev)} fill="none" stroke="var(--c-neutral)" strokeWidth="1.5" strokeDasharray="4 4" />
        <path d={area} fill="url(#lg)" />
        <path d={path(cur)} fill="none" stroke="var(--c-violet)" strokeWidth="2.2" strokeLinejoin="round" />
        {hover !== null && <><line x1={x(hover)} x2={x(hover)} y1={pt} y2={H - pb} stroke="var(--c-line)" /><circle cx={x(hover)} cy={y(cur[hover])} r="4" fill="var(--c-violet)" stroke="var(--c-card)" strokeWidth="2" /></>}
        <text x={pl} y={H - 6} fontSize="11" fill="var(--c-mute)">{shortDate(labels[0])}</text>
        <text x={W - pr} y={H - 6} fontSize="11" fill="var(--c-mute)" textAnchor="end">{shortDate(labels[labels.length - 1])}</text>
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute top-1 rounded-lg border border-line bg-elev px-3 py-2 text-xs shadow-lg" style={{ left: `clamp(0px, calc(${(x(hover) / W) * 100}% - 60px), calc(100% - 130px))` }}>
          <div className="text-tx2">{shortDate(labels[hover])}</div>
          <div className="tnum font-semibold text-tx">{fmt(cur[hover])}</div>
          <div className="tnum text-mute">{t('prev')} {fmt(prev[hover] ?? 0)}</div>
        </div>
      )}
    </div>
  )
}

export const PALETTE = ['var(--c-violet)', 'var(--c-info)', 'var(--c-ok)', 'var(--c-warn)', 'var(--c-bad)', 'var(--c-neutral)']

export function Donut({ data, center }: { data: { name: string; value: number }[]; center: string }) {
  const { t, tv } = useI18n()
  const total = data.reduce((s, d) => s + d.value, 0) || 1
  const R = 52, C = 2 * Math.PI * R
  let off = 0
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0 -rotate-90" role="img" aria-label={t('Share by channel')}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="var(--c-elev)" strokeWidth="16" />
        {data.map((d, i) => { const len = (d.value / total) * C; const el = <circle key={d.name} cx="70" cy="70" r={R} fill="none" stroke={PALETTE[i % PALETTE.length]} strokeWidth="16" strokeDasharray={`${Math.max(0, len - 2)} ${C}`} strokeDashoffset={-off} />; off += len; return el })}
        <text transform="rotate(90 70 70)" x="70" y="75" textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--c-tx)">{center}</text>
      </svg>
      <ul className="min-w-[140px] flex-1 space-y-2">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 text-tx2"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: PALETTE[i % PALETTE.length] }} />{tv(d.name)}</span>
            <span className="tnum font-medium">{((d.value / total) * 100).toFixed(0)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function BarList({ rows, fmt }: { rows: { name: string; value: number }[]; fmt: (n: number) => string }) {
  const { tv } = useI18n()
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="mb-1 flex justify-between text-sm"><span className="text-tx2">{tv(r.name)}</span><span className="tnum font-medium">{fmt(r.value)}</span></div>
          <div className="h-2 rounded-full bg-elev"><div className="h-2 rounded-full bg-violet" style={{ width: `${(r.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

export function Progress({ value, tone = 'violet' }: { value: number; tone?: 'violet' | 'warn' | 'bad' }) {
  const c = tone === 'violet' ? 'bg-violet' : tone === 'warn' ? 'bg-warn' : 'bg-bad'
  return <div className="h-2 rounded-full bg-elev" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><div className={`h-2 rounded-full ${c}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>
}
