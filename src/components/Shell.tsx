import { useState, type ReactNode } from 'react'
import type { Route } from '../lib/types'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { useTheme } from '../lib/theme'
import { useI18n } from '../lib/i18n'
import { clock } from '../lib/format'
import { LangSwitch } from './LangSwitch'
import { Button, IconButton } from './ui'

const NAV: { id: Route; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'analytics', label: 'Analytics', icon: 'analytics' },
  { id: 'products', label: 'Products', icon: 'products' },
  { id: 'expenses', label: 'Expenses', icon: 'expenses' },
]

export function Shell({ route, go, email, storeName, isDemo, guest, onSignIn, syncedAt, onSignOut, onSeed, onClear, busy, children }: {
  route: Route; go: (r: Route) => void; email: string; storeName: string; isDemo: boolean; guest: boolean; onSignIn: () => void; syncedAt: Date | null
  onSignOut: () => void; onSeed: () => void; onClear: () => void; busy: boolean; children: ReactNode
}) {
  const { mode, toggle } = useTheme()
  const { t } = useI18n()
  const [menu, setMenu] = useState(false)
  const time = syncedAt ? clock(syncedAt) : '...'
  return (
    <div className="min-h-screen bg-bg">
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-[72px] flex-col border-e border-line bg-bg2 p-3 md:flex lg:w-60 lg:p-4">
        <div className="mb-6 flex items-center gap-3 px-1"><Logo size={36} /><span className="hidden text-[17px] font-semibold tracking-wide lg:block">NUVORA</span></div>
        <nav className="flex flex-col gap-1" aria-label={t('Main')}>
          {NAV.map((n) => (
            <button key={n.id} onClick={() => go(n.id)} aria-current={route === n.id ? 'page' : undefined} title={t(n.label)}
              className={`flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${route === n.id ? 'bg-soft text-lav' : 'text-tx2 hover:bg-elev hover:text-tx'}`}>
              <Icon name={n.icon} /><span className="hidden lg:block">{t(n.label)}</span>
            </button>
          ))}
        </nav>
        <div className="mt-auto hidden rounded-xl border border-line bg-card p-3 lg:block">
          <p className="truncate text-sm font-medium">{storeName}</p>
          {guest ? <Button variant="primary" className="mt-2 w-full" onClick={onSignIn}>{t('Sign in')}</Button> : <p className="truncate text-xs text-mute">{email}</p>}
        </div>
      </aside>

      <div className="md:ps-[72px] lg:ps-60">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-bg/90 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-3 md:hidden"><Logo size={32} /><span className="font-semibold tracking-wide">NUVORA</span></div>
          <div className="hidden items-center gap-2 text-xs text-tx2 md:flex" role="status">
            <i className={`h-2 w-2 rounded-full ${busy ? 'bg-warn' : 'bg-ok'}`} />{busy ? t('Syncing…') : t('Synced {time}', { time })}
            {isDemo && <span className="ms-2 rounded-full bg-soft px-2 py-0.5 font-medium text-lav">{guest ? t('Sample data') : t('Demo data')}</span>}
          </div>
          <div className="relative flex items-center gap-1">
            <LangSwitch />
            <IconButton icon={mode === 'dark' ? 'sun' : 'moon'} label={mode === 'dark' ? t('Switch to light mode') : t('Switch to dark mode')} onClick={toggle} />
            {guest ? <Button variant="primary" className="!h-9 !px-4" onClick={onSignIn}>{t('Sign in')}</Button> : <button onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label={t('Account menu')} className="grid h-9 w-9 place-items-center rounded-full bg-soft text-sm font-semibold text-lav">{(email[0] ?? 'N').toUpperCase()}</button>}
            {!guest && menu && (
              <div className="absolute end-0 top-12 w-64 rounded-xl border border-line bg-card p-2 shadow-xl" onMouseLeave={() => setMenu(false)}>
                <p className="truncate px-3 py-2 text-xs text-mute">{email}</p>
                {!isDemo && <button className="w-full rounded-lg px-3 py-2 text-start text-sm hover:bg-elev" onClick={() => { setMenu(false); onSeed() }}>{t('Load demo data')}</button>}
                {isDemo && <button className="w-full rounded-lg px-3 py-2 text-start text-sm text-bad hover:bg-elev" onClick={() => { setMenu(false); onClear() }}>{t('Clear demo data')}</button>}
                <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-sm hover:bg-elev" onClick={onSignOut}><Icon name="logout" size={16} />{t('Sign out')}</button>
              </div>
            )}
          </div>
        </header>
        {guest && <div className="border-b border-line bg-soft px-4 py-2 text-center text-xs text-lav md:px-8" role="status">{t('You are viewing a sample shop. Sign in to use your own data.')}</div>}
        <main className="mx-auto max-w-[1280px] px-4 pb-28 pt-6 md:px-8 md:pb-12">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-bg2/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label={t('Main')}>
        {NAV.map((n) => (
          <button key={n.id} onClick={() => go(n.id)} aria-current={route === n.id ? 'page' : undefined} className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${route === n.id ? 'text-lav' : 'text-tx2'}`}>
            <Icon name={n.icon} size={20} />{t(n.label)}
          </button>
        ))}
      </nav>
    </div>
  )
}
