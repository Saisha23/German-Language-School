import { useState } from 'react'
import { useAuth } from '../../contexts/useAuth'

interface AuthCallbackPageProps {
  onContinueToSignIn?: () => void
}

function getCallbackLinkError() {
  const params = new URLSearchParams(`${window.location.search.slice(1)}&${window.location.hash.slice(1)}`)
  if (!params.has('error') && !params.has('error_code')) return ''
  return 'This verification link is invalid or has expired. Return to the website and create a new account or request a fresh verification email.'
}

export function AuthCallbackPage({ onContinueToSignIn }: AuthCallbackPageProps) {
  const { configured, loading, user, error, signOut } = useAuth()
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const callbackError = getCallbackLinkError()
  const verified = Boolean(user?.email_confirmed_at)

  const continueToSignIn = async () => {
    setBusy(true)
    setActionError('')
    try {
      if (user && !await signOut()) {
        setActionError('Your email is verified, but sign-out did not complete. Please try again.')
        return
      }
      if (onContinueToSignIn) onContinueToSignIn()
      else window.location.assign('/#reviews')
    } finally {
      setBusy(false)
    }
  }

  return <main className="reset-page">
    <section className="reset-card" aria-labelledby="callback-heading">
      <a className="reset-brand" href="/" aria-label="German Language School home"><span className="brand-mark">DE</span><span><strong>German Language</strong><small>School</small></span></a>
      {loading
        ? <p className="reset-state" role="status">Verifying your email address…</p>
        : !configured
          ? <><h1 id="callback-heading">Verification unavailable</h1><p className="reset-state" role="alert">Email verification is not configured. Please contact the school for help.</p></>
          : callbackError || error || !verified
            ? <><h1 id="callback-heading">Verification link unavailable</h1><p className="reset-state" role="alert">{callbackError || error || 'We could not confirm this email address. The link may be invalid or expired.'}</p><a className="button primary reset-submit" href="/#reviews">Return to sign in</a></>
            : <><h1 id="callback-heading">Email verified</h1><p className="reset-state reset-success" role="status">Your email{user?.email ? ` (${user.email})` : ''} is verified. Your account is ready; continue to sign in.</p>{actionError && <p className="auth-error" role="alert">{actionError}</p>}<button className="button primary reset-submit" type="button" onClick={() => void continueToSignIn()} disabled={busy}>{busy ? 'Signing out…' : 'Continue to sign in'}</button></>}
    </section>
  </main>
}
