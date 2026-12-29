import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useAuth } from '../../contexts/useAuth'

interface ResetPasswordPageProps {
  onReturnToSignIn?: () => void
}

const passwordMinLength = 12
const passwordMaxLength = 72

export function ResetPasswordPage({ onReturnToSignIn }: ResetPasswordPageProps) {
  const { configured, loading, user, recoveryReady, recoveryError, error, updatePassword } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [success, setSuccess] = useState(false)
  const redirectTimer = useRef<number | null>(null)

  useEffect(() => () => {
    if (redirectTimer.current !== null) window.clearTimeout(redirectTimer.current)
  }, [])

  const returnToSignIn = () => {
    if (onReturnToSignIn) onReturnToSignIn()
    else window.location.assign('/#reviews')
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError('')
    if (password.length < passwordMinLength || password.length > passwordMaxLength) {
      setFormError(`Password must be ${passwordMinLength}–${passwordMaxLength} characters.`)
      return
    }
    if (password !== confirmPassword) {
      setFormError('The passwords do not match.')
      return
    }

    setBusy(true)
    try {
      if (await updatePassword(password)) {
        setSuccess(true)
        setPassword('')
        setConfirmPassword('')
        redirectTimer.current = window.setTimeout(returnToSignIn, 1800)
      }
    } finally {
      setBusy(false)
    }
  }

  const invalidRecovery = recoveryError || (!user || !recoveryReady)

  return <main className="reset-page">
    <section className="reset-card" aria-labelledby="reset-heading">
      <a className="reset-brand" href="/" aria-label="German Language School home"><span className="brand-mark">DE</span><span><strong>German Language</strong><small>School</small></span></a>
      {loading
        ? <p className="reset-state" role="status">Verifying your password reset link…</p>
        : !configured
          ? <><h1 id="reset-heading">Password recovery unavailable</h1><p className="reset-state" role="alert">Password recovery is not configured. Please contact the school for help.</p></>
          : invalidRecovery
            ? <><h1 id="reset-heading">Reset link unavailable</h1><p className="reset-state" role="alert">{recoveryError || 'This password reset link is invalid or has expired. Request a new reset link and try again.'}</p><a className="button primary reset-submit" href="/#reviews">Return to sign in</a></>
            : success
              ? <><h1 id="reset-heading">Password updated</h1><p className="reset-state reset-success" role="status">Your password has been updated. You’ll be returned to sign in shortly.</p>{error && <p className="reset-warning" role="alert">{error}</p>}<button className="button primary reset-submit" type="button" onClick={returnToSignIn}>Continue to sign in</button></>
              : <>
                <h1 id="reset-heading">Choose a new password</h1>
                <p className="reset-intro">Create a new password for your German Language School account.</p>
                <form className="reset-form" onSubmit={(event) => void submit(event)} noValidate>
                  {formError && <p className="auth-error" role="alert">{formError}</p>}
                  {error && <p className="auth-error" role="alert">{error}</p>}
                  <label htmlFor="reset-password">New password<input id="reset-password" type="password" autoComplete="new-password" minLength={passwordMinLength} maxLength={passwordMaxLength} value={password} onChange={(event) => setPassword(event.target.value)} required /><small>Use {passwordMinLength}–{passwordMaxLength} characters.</small></label>
                  <label htmlFor="confirm-reset-password">Confirm new password<input id="confirm-reset-password" type="password" autoComplete="new-password" minLength={passwordMinLength} maxLength={passwordMaxLength} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></label>
                  <button className="button primary reset-submit" type="submit" disabled={busy}>{busy ? 'Updating password…' : 'Update password'}</button>
                </form>
              </>}
    </section>
  </main>
}
