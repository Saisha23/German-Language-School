import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type AuthSnapshot } from './auth-context'
import { registerWithEmail, requestPasswordReset as sendPasswordReset, updateRecoveredPassword } from '../services/authService'
import { supabaseClient } from '../services/supabase'

const recoveryStorageKey = 'german-school-password-recovery'

function getRecoveryLinkError() {
  const params = new URLSearchParams(`${window.location.search.slice(1)}&${window.location.hash.slice(1)}`)
  const code = params.get('error_code')
  if (params.has('error') || code === 'otp_expired' || code === 'access_denied') {
    return 'This password recovery link is invalid or has expired. Request a new reset link.'
  }
  return ''
}

function hasRecoveryMarker() {
  try {
    return window.sessionStorage.getItem(recoveryStorageKey) === 'true'
  } catch {
    return false
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<AuthSnapshot>({
    session: null,
    profileUserId: null,
    profileEmailConfirmation: null,
    role: null,
    profileError: '',
  })
  const [sessionLoading, setSessionLoading] = useState(Boolean(supabaseClient))
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [recoveryReady, setRecoveryReady] = useState(hasRecoveryMarker)
  const [recoveryError, setRecoveryError] = useState(getRecoveryLinkError)

  useEffect(() => {
    if (!supabaseClient) return
    let active = true
    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      setSnapshot((current) => ({ ...current, session: nextSession }))
      setSessionLoading(false)
      setError('')
      setNotice('')
      if (event === 'PASSWORD_RECOVERY') {
        try {
          window.sessionStorage.setItem(recoveryStorageKey, 'true')
          setRecoveryReady(true)
          setRecoveryError('')
        } catch {
          setRecoveryReady(false)
          setRecoveryError('Your browser could not preserve this recovery session. Reopen the reset link and try again.')
        }
      } else if (event === 'SIGNED_OUT') {
        try {
          window.sessionStorage.removeItem(recoveryStorageKey)
        } catch {
          // Recovery state also requires an active Supabase session.
        }
        setRecoveryReady(false)
      } else if (event === 'SIGNED_IN') {
        try {
          window.sessionStorage.removeItem(recoveryStorageKey)
        } catch {
          // A normal sign-in must not reuse a previous recovery flow.
        }
        setRecoveryReady(false)
      }
    })
    void supabaseClient.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return
      if (sessionError) setError(sessionError.message)
      setSnapshot((current) => ({ ...current, session: data.session }))
      setSessionLoading(false)
    }, () => {
      if (active) {
        setError('Unable to restore your sign-in session.')
        setSessionLoading(false)
      }
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const user = snapshot.session?.user ?? null
  const userId = user?.id
  const emailConfirmation = user?.email_confirmed_at ?? null
  useEffect(() => {
    if (!supabaseClient || !userId) return
    let active = true
    void supabaseClient.from('profiles').select('role').eq('user_id', userId).maybeSingle().then(({ data, error: profileError }) => {
      if (!active) return
      const profileState = {
        profileUserId: userId,
        profileEmailConfirmation: emailConfirmation,
        role: profileError ? null : data?.role ?? null,
        profileError: profileError
          ? 'Your account permissions could not be loaded. Try reloading or contact the school.'
          : !data ? 'Your account profile is not ready yet. Please try again shortly.' : '',
      }
      setSnapshot((current) => ({ ...current, ...profileState }))
      if (profileError) {
        setError(profileState.profileError)
      }
    }, () => {
      if (active) setSnapshot((current) => ({
        ...current,
        profileUserId: userId,
        profileEmailConfirmation: emailConfirmation,
        role: null,
        profileError: 'Your account permissions could not be loaded. Check your connection and retry.',
      }))
    })
    return () => { active = false }
  }, [userId, emailConfirmation])

  const profileMatchesSession = Boolean(userId)
    && snapshot.profileUserId === userId
    && snapshot.profileEmailConfirmation === emailConfirmation
  const role = profileMatchesSession ? snapshot.role : null
  const profileLoading = Boolean(userId) && !profileMatchesSession

  const value = useMemo(() => ({
    user,
    role,
    loading: sessionLoading || profileLoading,
    configured: Boolean(supabaseClient),
    error: error || (profileMatchesSession ? snapshot.profileError : ''),
    notice,
    signIn: async (email: string, password: string) => {
      if (!supabaseClient) return false
      setError('')
      setNotice('')
      const { error: authError } = await supabaseClient.auth.signInWithPassword({ email: email.trim(), password })
      if (authError) {
        setError(authError.message)
        return false
      }
      return true
    },
    signUp: async (name: string, email: string, password: string) => {
      if (!supabaseClient) return false
      setError('')
      setNotice('')
      const result = await registerWithEmail(supabaseClient, name, email, password, window.location.origin)
      if (!result.ok) {
        setError(result.error)
        return false
      }
      if (!result.sessionCreated) setNotice('Check your email to verify your account before signing in.')
      else setNotice('Your account is ready. You can now submit a review.')
      return true
    },
    requestPasswordReset: async (email: string) => {
      if (!supabaseClient) {
        setError('Password recovery is unavailable until Supabase is configured.')
        return false
      }
      setError('')
      setNotice('')
      const result = await sendPasswordReset(supabaseClient, email, window.location.origin)
      if (!result.ok) {
        setError(result.error)
        return false
      }
      setNotice('If an account exists for that email, a password reset link is on its way.')
      return true
    },
    updatePassword: async (password: string) => {
      if (!supabaseClient) {
        setError('Password recovery is unavailable until Supabase is configured.')
        return false
      }
      setError('')
      setNotice('')
      const result = await updateRecoveredPassword(supabaseClient, password)
      if (!result.ok) {
        setError(result.error)
        return false
      }
      setRecoveryReady(false)
      setRecoveryError('')
      try {
        window.sessionStorage.removeItem(recoveryStorageKey)
      } catch {
        // The signed-out state prevents this marker from authorizing another reset.
      }
      if (result.signOutError) setError(result.signOutError)
      return true
    },
    signOut: async () => {
      if (!supabaseClient) return false
      const { error: authError } = await supabaseClient.auth.signOut()
      if (authError) {
        setError(authError.message)
        return false
      }
      setNotice('You have signed out.')
      return true
    },
    recoveryReady,
    recoveryError,
  }), [user, role, sessionLoading, profileLoading, error, notice, profileMatchesSession, snapshot.profileError, recoveryReady, recoveryError])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
