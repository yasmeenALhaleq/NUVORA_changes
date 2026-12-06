import { useCallback, useEffect, useState } from 'react'
import { neon } from './lib/neon'
import { ThemeProvider } from './lib/theme'
import { AppContext } from './lib/app-context'
import { clearDemo, ensureStore, loadAll, seedDemo } from './lib/data'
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

function Splash({ text }: { text: string }) {
  return <div className="grid min-h-screen place-items-center bg-bg"><div className="flex flex-col items-center gap-4"><Logo size={56} /><p className="text-sm text-tx2" role="status">{text}</p></div></div>
}

function Root() {
  const [boot, setBoot] = useState<'loading' | 'out' | 'in'>('loading')
  const [email, setEmail] = useState('')
  const [data, setData] = useState<AppData | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [syncedAt, setSyncedAt] = useState<Date | null>(null)
  const [route, setRoute] = useState<Route>(readRoute())

  useEffect(() => { const f = () => setRoute(readRoute()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  const go = (r: Route) => { location.hash = `/${r}`; window.scrollTo(0, 0) }

  const hydrate = useCallback(async (name: string) => {
    setBusy(true); setError('')
    try {
      const store = await ensureStore(name ? `${name}'s shop` : 'My shop')
      setData(await loadAll(store)); setSyncedAt(new Date())
    } catch (e: any) { setError(e?.message ?? 'Could not load your data.') } finally { setBusy(false) }
  }, [])

  const start = useCallback(async () => {
    try {
      const { data: s } = await neon.auth.getSession()
      if (s?.session && s?.user) { setEmail(s.user.email ?? ''); setBoot('in'); await hydrate((s.user.name ?? '').split(' ')[0]) }
      else setBoot('out')
    } catch { setBoot('out') }
  }, [hydrate])
  useEffect(() => { start() }, [start])

  const reload = useCallback(async () => { if (!data) return; setBusy(true); try { setData(await loadAll(data.store)); setSyncedAt(new Date()) } finally { setBusy(false) } }, [data])
  const signOut = async () => { try { await neon.auth.signOut() } catch {} setData(null); setBoot('out') }

  if (boot === 'loading') return <Splash text="Loading NUVORA…" />
  if (boot === 'out') return <AuthScreen onDone={start} />
  if (error) return (
    <div className="grid min-h-screen place-items-center bg-bg px-4 text-center"><div className="max-w-sm space-y-4"><Logo size={48} /><p className="font-medium">We couldn't load your data.</p><p className="text-sm text-tx2">{error}</p><div className="flex justify-center gap-2"><Button variant="primary" onClick={start}>Try again</Button><Button onClick={signOut}>Sign out</Button></div></div></div>
  )
  if (!data) return <Splash text="Loading your shop…" />

  const page = route === 'analytics' ? <Analytics /> : route === 'products' ? <Products /> : route === 'expenses' ? <Expenses /> : <Dashboard />
  return (
    <AppContext.Provider value={{ data, reload, cur: data.store.currency }}>
      <Shell route={route} go={go} email={email} storeName={data.store.name} isDemo={data.store.is_demo} syncedAt={syncedAt} busy={busy} onSignOut={signOut}
        onSeed={async () => { setBusy(true); await seedDemo(); await reload() }}
        onClear={async () => { if (!confirm('Remove all demo data from your shop? Your own data is not affected.')) return; setBusy(true); await clearDemo(data.store.id); await hydrate(''); }}>
        {page}
      </Shell>
    </AppContext.Provider>
  )
}

export default function App() { return <ThemeProvider><Root /></ThemeProvider> }
