import { useState, type FormEvent } from 'react'
import { neon } from '../lib/neon'
import { Logo } from './Logo'
import { Button, Field, Input } from './ui'

export function AuthScreen({ onDone }: { onDone: () => void }) {
  const [signUp, setSignUp] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      if (signUp) await neon.auth.signUp.email({ name: name.trim() || email.split('@')[0], email, password })
      else await neon.auth.signIn.email({ email, password })
      onDone()
    } catch (e: any) {
      const m = String(e?.message ?? '')
      setErr(/invalid|credentials/i.test(m) ? 'Email or password is incorrect.' : /exist|already/i.test(m) ? 'An account with this email already exists. Try signing in.' : m || 'Something went wrong. Please try again.')
    } finally { setBusy(false) }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-bg px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <Logo size={56} />
          <h1 className="text-2xl font-semibold tracking-tight">{signUp ? 'Create your NUVORA account' : 'Welcome back to NUVORA'}</h1>
          <p className="text-sm text-tx2">Your shop's numbers in one calm dashboard.</p>
        </div>
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-line bg-card p-6">
          {signUp && <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Your name" /></Field>}
          <Field label="Email"><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@shop.com" /></Field>
          <Field label="Password"><Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={signUp ? 'new-password' : 'current-password'} placeholder="At least 8 characters" /></Field>
          {err && <p role="alert" className="text-sm text-bad">{err}</p>}
          <Button type="submit" variant="primary" className="w-full" disabled={busy}>{busy ? 'One moment…' : signUp ? 'Create account' : 'Sign in'}</Button>
        </form>
        <p className="mt-5 text-center text-sm text-tx2">
          {signUp ? 'Already have an account?' : 'New to NUVORA?'}{' '}
          <button className="font-medium text-lav hover:underline" onClick={() => { setSignUp(!signUp); setErr('') }}>{signUp ? 'Sign in' : 'Create an account'}</button>
        </p>
      </div>
    </div>
  )
}
