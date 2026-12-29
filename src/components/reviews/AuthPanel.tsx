import { useState, type FormEvent } from 'react'
import { useAuth } from '../../contexts/useAuth'

export function AuthPanel() {
  const { user, role, loading, configured, error, notice, signIn, signUp, requestPasswordReset, signOut } = useAuth()
  const [mode, setMode] = useState<'sign-in' | 'sign-up' | 'forgot-password'>('sign-in')
  const [name, setName] = useState('')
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
    if (mode !== 'forgot-password' && (password.length < 12 || password.length > 72)) {
      setFormError('Password must be 12–72 characters.')
      return
    }
    if (mode === 'sign-up' && (name.trim().length < 2 || name.trim().length > 80)) {
      setFormError('Name must be 2–80 characters.')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const success = mode === 'forgot-password'
        ? await requestPasswordReset(email)
        : mode === 'sign-in' ? await signIn(email, password) : await signUp(name, email, password)
      if (success) {
        setPassword('')
        if (mode === 'sign-up') {
          setName('')
          window.location.hash = 'reviews'
        }
      }
    } finally {
      setBusy(false)
    }
  }
  if (!configured) return <div className="auth-message" role="status">Sign-in and shared reviews will be available after Supabase is configured.</div>
  if (loading && !user) return <div className="auth-message" role="status">Checking sign-in status…</div>
  if (user) return <div className="auth-panel signed-in">
    <div><b>Signed in</b><span>{user.email}</span>{role === 'admin' && <small className="admin-badge">Administrator</small>}</div>
    <button className="auth-button" onClick={() => void signOut()}>Sign out</button>
    {(error || notice) && <p className={error ? 'auth-error' : 'auth-notice'} role={error ? 'alert' : 'status'}>{error || notice}</p>}
  </div>
  if (mode === 'forgot-password') return <div className="auth-panel">
    <div><b>Reset your password</b><p className="auth-help">Enter your account email and we’ll send a secure reset link.</p></div>
    <form className="auth-form recovery-request-form" onSubmit={(event) => void submit(event)}>
      {error && <p className="auth-error" role="alert">{error}</p>}
      {formError && <p className="auth-error" role="alert">{formError}</p>}
      {notice && <p className="auth-notice" role="status">{notice}</p>}
      <label htmlFor="review-auth-email">Email address<input id="review-auth-email" type="email" autoComplete="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
      <div className="auth-recovery-actions">
        <button className="auth-button" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        <button className="auth-text-button" type="button" onClick={() => { setMode('sign-in'); setFormError('') }}>Back to sign in</button>
      </div>
    </form>
  </div>
  return <div className="auth-panel">
    <div className="auth-switch" role="tablist" aria-label="Account access">
      <button role="tab" aria-selected={mode === 'sign-in'} onClick={() => setMode('sign-in')}>Sign in</button>
      <button role="tab" aria-selected={mode === 'sign-up'} onClick={() => setMode('sign-up')}>Create account</button>
    </div>
    <form className="auth-form" onSubmit={(event) => void submit(event)}>
      {error && <p className="auth-error" role="alert">{error}</p>}
      {formError && <p className="auth-error" role="alert">{formError}</p>}
      {notice && <p className="auth-notice" role="status">{notice}</p>}
      {mode === 'sign-up' && <label htmlFor="review-auth-name">Name<input id="review-auth-name" type="text" autoComplete="name" minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} required /></label>}
      <label htmlFor="review-auth-email">Email address<input id="review-auth-email" type="email" autoComplete="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
      <div className="auth-password-field"><label htmlFor="review-auth-password">Password<input id="review-auth-password" type="password" autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} minLength={12} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} required /><small>Use 12–72 characters.</small></label>{mode === 'sign-in' && <button className="auth-text-button auth-forgot" type="button" onClick={() => { setMode('forgot-password'); setFormError('') }}>Forgot password?</button>}</div>
      <button className="auth-button" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account'}</button>
    </form>
  </div>
}
