import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { neon } from './lib/neon'
import { ThemeProvider } from './lib/theme'
import { I18nProvider, useI18n } from './lib/i18n'
import { AppContext } from './lib/app-context'
import { clearDemo, ensureStore, loadAll, seedDemo } from './lib/data'
import { buildGuestData } from './lib/guest'
import type { AppData, Route } from './lib/types'
import { AuthScreen } from './components/AuthScreen'
import { Shell } from './components/Shell'
import { Logo } from './components/Logo'
import { Button } from './components/ui'
import Dashboard from './pages/Dashboard'
import Analytics from './pages/Analytics'
import Products from './pages/Products'
import Expenses from './pages/Expenses'

const ROUTES: Route[] = ['dashboard', 'analytics', 'products', 'expenses']
const readRoute = (): Route => { const h = location.hash.replace('#/', ''); return (ROUTES as string[]).includes(h) ? (h as Route) : 'dashboard' }

// Arriving from a password-reset email: ?reset=1&token=... (or ?error=... when the link is bad).
function readReset() {
  const q = new URLSearchParams(location.search)
  const token = q.get('token')
  const failed = !token && (q.has('error') || q.get('reset') === '1')
  return token || failed ? { token, failed } : null
}
const cleanUrl = () => history.replaceState(null, '', location.pathname + location.hash)

function Splash({ text }: { text: string }) {
  return <div className="grid min-h-screen place-items-center bg-bg"><div className="flex flex-col items-center gap-4"><Logo size={56} /><p className="text-sm text-tx2" role="status">{text}</p></div></div>
}

function Root() {
  const { t } = useI18n()
  const [reset, setReset] = useState(readReset)
  const tRef = useRef(t)
  tRef.current = t // keeps data loading stable when the language is switched
  const [boot, setBoot] = useState<'loading' | 'out' | 'in'>('loading')
  const [email, setEmail] = useState('')
  const [data, setData] = useState<AppData | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [syncedAt, setSyncedAt] = useState<Date | null>(null)
  const [route, setRoute] = useState<Route>(readRoute())
  const [authOpen, setAuthOpen] = useState(false)
  const guestData = useMemo(buildGuestData, [])

  useEffect(() => { const f = () => setRoute(readRoute()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  const go = (r: Route) => { location.hash = `/${r}`; window.scrollTo(0, 0) }

  const hydrate = useCallback(async (name: string) => {
    setBusy(true); setError('')
    try {
      const store = await ensureStore(name ? tRef.current("{name}'s shop", { name }) : tRef.current('My shop'))
      setData(await loadAll(store)); setSyncedAt(new Date())
    } catch (e: any) { setError(e?.message ?? tRef.current('Could not load your data.')) } finally { setBusy(false) }
  }, [])

  const start = useCallback(async () => {
    try {
      const { data: s } = await neon.auth.getSession()
      if (s?.session && s?.user) { setEmail(s.user.email ?? ''); setAuthOpen(false); setBoot('in'); await hydrate((s.user.name ?? '').split(' ')[0]) }
      else setBoot('out')
    } catch { setBoot('out') }
  }, [hydrate])
  useEffect(() => { start() }, [start])

  const reload = useCallback(async () => { if (!data) return; setBusy(true); try { setData(await loadAll(data.store)); setSyncedAt(new Date()) } finally { setBusy(false) } }, [data])
  const signOut = async () => { try { await neon.auth.signOut() } catch {} setData(null); setBoot('out') }

  if (reset) return <AuthScreen onDone={start} resetToken={reset.token} resetFailed={reset.failed} onResetFinished={() => { cleanUrl(); setReset(null); setBoot('out') }} />
  if (boot === 'loading') return <Splash text={t('Loading NUVORA…')} />
  const guest = boot === 'out'
  if (!guest && error) return (
    <div className="grid min-h-screen place-items-center bg-bg px-4 text-center"><div className="max-w-sm space-y-4"><Logo size={48} /><p className="font-medium">{t("We couldn't load your data.")}</p><p className="text-sm text-tx2">{error}</p><div className="flex justify-center gap-2"><Button variant="primary" onClick={start}>{t('Try again')}</Button><Button onClick={signOut}>{t('Sign out')}</Button></div></div></div>
  )
  if (!guest && !data) return <Splash text={t('Loading your shop…')} />
  const view = guest ? guestData : data!

  const page = route === 'analytics' ? <Analytics /> : route === 'products' ? <Products /> : route === 'expenses' ? <Expenses /> : <Dashboard />
  return (
    <AppContext.Provider value={{ data: view, reload: guest ? async () => {} : reload, cur: view.store.currency, guest, requireAuth: () => { if (guest) setAuthOpen(true); return guest } }}>
      <Shell route={route} go={go} email={email} storeName={view.store.name} isDemo={view.store.is_demo} guest={guest} onSignIn={() => setAuthOpen(true)} syncedAt={syncedAt} busy={busy} onSignOut={signOut}
        onSeed={async () => { setBusy(true); await seedDemo(); await reload() }}
        onClear={async () => { if (!confirm(t('Remove all demo data from your shop? Your own data is not affected.'))) return; setBusy(true); await clearDemo(view.store.id); await hydrate(''); }}>
        {page}
      </Shell>
      {guest && authOpen && <div className="fixed inset-0 z-50 overflow-y-auto bg-bg"><AuthScreen onDone={start} onClose={() => setAuthOpen(false)} /></div>}
    </AppContext.Provider>
  )
}

export default function App() { return <I18nProvider><ThemeProvider><Root /></ThemeProvider></I18nProvider> }
