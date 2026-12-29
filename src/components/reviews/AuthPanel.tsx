import { useState, type FormEvent } from 'react'
import { useAuth } from '../../contexts/useAuth'

export function AuthPanel() {
  const { user, role, loading, configured, error, notice, signIn, requestPasswordReset, signOut } = useAuth()
  const [mode, setMode] = useState<'sign-in' | 'forgot-password'>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) {
      setFormError('Enter a valid email address.')
      return
    }
    if (mode === 'sign-in' && (password.length < 12 || password.length > 72)) {
      setFormError('Password must be 12–72 characters.')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const success = mode === 'forgot-password'
        ? await requestPasswordReset(email)
        : await signIn(email, password)
      if (success) setPassword('')
    } finally {
      setBusy(false)
    }
  }

  if (!configured) return <div className="auth-message" role="status">Shared reviews are unavailable until Supabase is configured.</div>
  if (!user && loading) return <div className="auth-message" role="status">Preparing a secure visitor session…</div>

  if (user && !user.is_anonymous) return <div className="auth-panel signed-in">
    <div><b>{role === 'admin' ? 'Administrator signed in' : 'Signed in'}</b><span>{user.email}</span>{role === 'admin' && <small className="admin-badge">Administrator</small>}</div>
    <button className="auth-button" onClick={() => void signOut()}>Sign out</button>
    {(error || notice) && <p className={error ? 'auth-error' : 'auth-notice'} role={error ? 'alert' : 'status'}>{error || notice}</p>}
  </div>

  return <div className="auth-entry">
    {error && <p className="auth-error auth-session-error" role="alert">{error}</p>}
    <details className="auth-panel admin-auth">
      <summary>Administrator sign in</summary>
      <div className="admin-auth-content">
        {mode === 'forgot-password'
          ? <div>
            <p className="auth-help">Enter your administrator email and we’ll send a secure reset link.</p>
            <form className="auth-form recovery-request-form" onSubmit={(event) => void submit(event)}>
              {formError && <p className="auth-error" role="alert">{formError}</p>}
              {notice && <p className="auth-notice" role="status">{notice}</p>}
              <label htmlFor="review-auth-email">Email address<input id="review-auth-email" type="email" autoComplete="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
              <div className="auth-recovery-actions">
                <button className="auth-button" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
                <button className="auth-text-button" type="button" onClick={() => { setMode('sign-in'); setFormError('') }}>Back to sign in</button>
              </div>
            </form>
          </div>
          : <form className="auth-form" onSubmit={(event) => void submit(event)}>
            {formError && <p className="auth-error" role="alert">{formError}</p>}
            <label htmlFor="review-auth-email">Email address<input id="review-auth-email" type="email" autoComplete="username" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <div className="auth-password-field"><label htmlFor="review-auth-password">Password<input id="review-auth-password" type="password" autoComplete="current-password" minLength={12} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} required /><small>Use 12–72 characters.</small></label><button className="auth-text-button auth-forgot" type="button" onClick={() => { setMode('forgot-password'); setFormError('') }}>Forgot password?</button></div>
            <button className="auth-button" type="submit" disabled={busy}>{busy ? 'Please wait…' : 'Sign in'}</button>
          </form>}
      </div>
    </details>
  </div>
}
