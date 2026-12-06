import { useEffect, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes } from 'react'
import { Icon } from './Icon'
import { useI18n } from '../lib/i18n'

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-2xl border border-line bg-card p-5 ${className}`}>{children}</section>
)
export const CardTitle = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <div className="mb-4 flex items-center justify-between gap-3">
    <h2 className="text-[15px] font-semibold text-tx">{children}</h2>
    {right}
  </div>
)

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger'; icon?: string }
export function Button({ variant = 'ghost', icon, children, className = '', ...p }: BtnProps) {
  const v = variant === 'primary' ? 'bg-violet text-white hover:bg-violet-hover' : variant === 'danger' ? 'border border-line text-bad hover:bg-elev' : 'border border-line text-tx hover:bg-elev'
  return (
    <button {...p} className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors disabled:opacity-50 ${v} ${className}`}>
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  )
}
export const IconButton = ({ icon, label, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: string; label: string }) => (
  <button {...p} aria-label={label} title={label} className="grid h-9 w-9 place-items-center rounded-lg text-tx2 transition-colors hover:bg-elev hover:text-tx">
    <Icon name={icon} size={16} />
  </button>
)

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-tx2">{label}</span>
      {children}
    </label>
  )
}
const inputCls = 'h-10 w-full rounded-xl border border-line bg-bg2 px-3 text-sm text-tx placeholder:text-mute focus:border-violet focus:outline-none'
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`${inputCls} ${p.className ?? ''}`} />
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={`${inputCls} ${p.className ?? ''}`} />

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useI18n()
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/60 sm:place-items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-line bg-card p-6 sm:max-w-md sm:rounded-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-base font-semibold">{title}</h3>
          <IconButton icon="x" label={t('Close')} onClick={onClose} />
        </div>
        {children}
      </div>
    </div>
  )
}

export function Chip({ tone = 'neutral', children }: { tone?: 'ok' | 'warn' | 'bad' | 'neutral' | 'violet'; children: ReactNode }) {
  const c = { ok: 'text-ok bg-ok/10', warn: 'text-warn bg-warn/10', bad: 'text-bad bg-bad/10', neutral: 'text-tx2 bg-elev', violet: 'text-lav bg-soft' }[tone]
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${c}`}>{children}</span>
}
export function Delta({ value }: { value: number }) {
  const up = value >= 0
  return (
    <span className={`tnum inline-flex items-center gap-1 text-xs font-medium ${up ? 'text-ok' : 'text-bad'}`}>
      <Icon name={up ? 'up' : 'down'} size={12} />
      {Math.abs(value).toFixed(1)}%
    </span>
  )
}
export const Empty = ({ title, hint, action }: { title: string; hint: string; action?: ReactNode }) => (
  <div className="flex flex-col items-center gap-2 py-10 text-center">
    <p className="text-sm font-medium text-tx">{title}</p>
    <p className="max-w-sm text-sm text-tx2">{hint}</p>
    {action && <div className="mt-3">{action}</div>}
  </div>
)
export const PageHead = ({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {sub && <p className="mt-1 text-sm text-tx2">{sub}</p>}
    </div>
    {right}
  </div>
)
export function Segmented<T extends string | number>({ value, options, onChange }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-xl border border-line bg-bg2 p-1" role="group">
      {options.map((o) => (
        <button key={String(o.v)} onClick={() => onChange(o.v)} aria-pressed={o.v === value} className={`h-8 rounded-lg px-3 text-sm font-medium transition-colors ${o.v === value ? 'bg-elev text-tx' : 'text-tx2 hover:text-tx'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
