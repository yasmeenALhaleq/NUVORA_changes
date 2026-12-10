import { useState, type FormEvent } from 'react'
import { neon } from '../lib/neon'
import { useI18n } from '../lib/i18n'
import { Logo } from './Logo'
import { LangSwitch } from './LangSwitch'
import { Button, Field, Input } from './ui'

type Mode = 'signin' | 'signup' | 'forgot' | 'sent' | 'reset' | 'badlink'

// Where the emailed reset link brings the person back to: this same page, with ?reset=1&token=... added by the auth service.
const resetRedirect = () => `${location.origin}${location.pathname}?reset=1`

export function AuthScreen({ onDone, onClose, resetToken, resetFailed, onResetFinished }: {
  onDone: () => void
  onClose?: () => void           // set when shown over the guest view: lets the person go back to browsing
  resetToken?: string | null     // present when the person arrived from a reset-password email
  resetFailed?: boolean          // the link was invalid or expired
  onResetFinished?: () => void   // clears the token from the address bar
}) {
  const { t } = useI18n()
  const [mode, setMode] = useState<Mode>(resetToken ? 'reset' : resetFailed ? 'badlink' : 'signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const signUp = mode === 'signup'

  const go = (m: Mode) => { setMode(m); setErr(''); setInfo(''); setPassword(''); setConfirm('') }
  const explain = (e: any) => {
    const code = String(e?.code ?? '')
    const m = String(e?.message ?? '')
    if (/INVALID_EMAIL_OR_PASSWORD/.test(code) || /invalid|credentials/i.test(m)) return t('Email or password is incorrect.')
    if (/EXISTS/.test(code) || /exist|already/i.test(m)) return t('An account with this email already exists. Try signing in.')
    if (/PASSWORD_TOO_SHORT/.test(code)) return t('Password must be at least 8 characters.')
    return t('Something went wrong. Please try again.')
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setErr(''); setInfo(''); setBusy(true)
    try {
      if (mode === 'forgot') {
        try {
          await neon.auth.requestPasswordReset({ email: email.trim(), redirectTo: resetRedirect() })
        } catch (x: any) {
          // Never reveal whether an email has an account; only surface real delivery or setup problems.
          if (/not.?found|no user|USER_NOT_FOUND/i.test(`${x?.code} ${x?.message}`)) { /* treated as sent */ }
          else { setErr(t('Could not send the email. Please try again in a moment.')); return }
        }
        setMode('sent')
      } else if (mode === 'reset') {
        if (password.length < 8) { setErr(t('Password must be at least 8 characters.')); return }
        if (password !== confirm) { setErr(t('Passwords do not match.')); return }
        try {
          await neon.auth.resetPassword({ newPassword: password, token: resetToken ?? '' })
        } catch { setMode('badlink'); setErr(''); return }
        onResetFinished?.()
        go('signin'); setInfo(t('Your password was updated. Sign in with the new one.'))
      } else if (signUp) {
        await neon.auth.signUp.email({ name: name.trim() || email.split('@')[0], email: email.trim(), password })
        onDone()
      } else {
        await neon.auth.signIn.email({ email: email.trim(), password })
        onDone()
      }
    } catch (x: any) { setErr(explain(x)) } finally { setBusy(false) }
  }

  const title = { signin: 'Welcome back to NUVORA', signup: 'Create your NUVORA account', forgot: 'Reset your password', sent: 'Check your email', reset: 'Choose a new password', badlink: 'Reset your password' }[mode]
  const sub = mode === 'forgot' ? "Enter your email and we'll send you a link to choose a new password." : mode === 'signin' || mode === 'signup' ? "Your shop's numbers in one calm dashboard." : ''

  return (
    <div className="relative grid min-h-screen place-items-center bg-bg px-4">
      <LangSwitch className="absolute end-3 top-3" />
      {onClose && <Button className="absolute start-3 top-3" onClick={onClose}>{t('Keep browsing')}</Button>}
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <Logo size={56} />
          <h1 className="text-2xl font-semibold tracking-tight">{t(title)}</h1>
          {sub && <p className="text-sm text-tx2">{t(sub)}</p>}
          {onClose && (mode === 'signin' || mode === 'signup') && <p className="text-sm text-tx2">{t('Sign in to add, edit or delete data in your own shop.')}</p>}
        </div>

        {mode === 'sent' ? (
          <div className="space-y-4 rounded-2xl border border-line bg-card p-6 text-center">
            <p role="status" className="text-sm text-tx">{t("If an account exists for {email}, we've sent a link to reset your password. The link works for 1 hour.", { email: email.trim() })}</p>
            <p className="text-sm text-tx2">{t('Also check your spam folder.')}</p>
            <Button className="w-full" onClick={() => go('signin')}>{t('Back to sign in')}</Button>
          </div>
        ) : mode === 'badlink' ? (
          <div className="space-y-4 rounded-2xl border border-line bg-card p-6 text-center">
            <p role="alert" className="text-sm text-bad">{t('This reset link is invalid or has expired.')}</p>
            <Button variant="primary" className="w-full" onClick={() => { onResetFinished?.(); go('forgot') }}>{t('Request a new link')}</Button>
            <Button className="w-full" onClick={() => { onResetFinished?.(); go('signin') }}>{t('Back to sign in')}</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 rounded-2xl border border-line bg-card p-6">
            {signUp && <Field label={t('Name')}><Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder={t('Your name')} /></Field>}
            {mode !== 'reset' && <Field label={t('Email')}><Input dir="ltr" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@shop.com" className="text-start" /></Field>}
            {mode !== 'forgot' && (
              <Field label={mode === 'reset' ? t('New password') : t('Password')}>
                <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} placeholder={t('At least 8 characters')} />
              </Field>
            )}
            {mode === 'reset' && (
              <Field label={t('Confirm new password')}>
                <Input type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
              </Field>
            )}
            {mode === 'signin' && (
              <div className="-mt-1 text-end"><button type="button" className="text-sm font-medium text-lav hover:underline" onClick={() => go('forgot')}>{t('Forgot password?')}</button></div>
            )}
            {info && <p role="status" className="text-sm text-ok">{info}</p>}
            {err && <p role="alert" className="text-sm text-bad">{err}</p>}
            <Button type="submit" variant="primary" className="w-full" disabled={busy}>
              {busy ? t('One moment…') : mode === 'forgot' ? t('Send reset link') : mode === 'reset' ? t('Save new password') : signUp ? t('Create account') : t('Sign in')}
            </Button>
            {mode === 'forgot' && <Button type="button" className="w-full" onClick={() => go('signin')}>{t('Back to sign in')}</Button>}
          </form>
        )}

        {(mode === 'signin' || mode === 'signup') && (
          <p className="mt-5 text-center text-sm text-tx2">
            {signUp ? t('Already have an account?') : t('New to NUVORA?')}{' '}
            <button className="font-medium text-lav hover:underline" onClick={() => go(signUp ? 'signin' : 'signup')}>{signUp ? t('Sign in') : t('Create an account')}</button>
          </p>
        )}
      </div>
    </div>
  )
}
