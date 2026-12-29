import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AuthContext, type AuthSnapshot } from './auth-context'
import { requestPasswordReset as sendPasswordReset, updateRecoveredPassword } from '../services/authService'
import { supabaseClient } from '../services/supabase'
import type { Database } from '../types/database'
import type { SupabaseClient } from '@supabase/supabase-js'

const recoveryStorageKey = 'german-school-password-recovery'
let anonymousSignInRequest: ReturnType<SupabaseClient<Database>['auth']['signInAnonymously']> | null = null

function signInAnonymouslyOnce(client: SupabaseClient<Database>) {
  if (!anonymousSignInRequest) {
    const request = client.auth.signInAnonymously()
    anonymousSignInRequest = request
    void request.then(
      () => { if (anonymousSignInRequest === request) anonymousSignInRequest = null },
      () => { if (anonymousSignInRequest === request) anonymousSignInRequest = null },
    )
  }
  return anonymousSignInRequest
}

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
    profileEmail: null,
    role: null,
    profileError: '',
  })
  const [sessionLoading, setSessionLoading] = useState(Boolean(supabaseClient))
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [recoveryReady, setRecoveryReady] = useState(hasRecoveryMarker)
  const [recoveryError, setRecoveryError] = useState(getRecoveryLinkError)
  const sessionRestored = useRef(false)
  const visitorSessionSetup = useRef<() => Promise<boolean>>(async () => false)

  useEffect(() => {
    const client = supabaseClient
    if (!client) return
    let active = true
    let hasSession = false
    let signOutTimer: number | undefined

    const ensureAnonymousSession = async (sessionAlreadyChecked = false): Promise<boolean> => {
      if (!active) return false
      if (!sessionRestored.current) {
        setError('Your secure visitor session is still loading. Wait a moment, then retry.')
        return false
      }
      if (hasSession) return true
      setSessionLoading(true)
      setError('')
      try {
        if (!sessionAlreadyChecked) {
          const { data: sessionData, error: sessionError } = await client.auth.getSession()
          if (!active) return false
          if (hasSession) {
            setSessionLoading(false)
            return true
          }
          if (sessionError) {
            setError(sessionError.message)
            setSessionLoading(false)
            return false
          }
          if (sessionData.session) {
            hasSession = true
            setSnapshot((current) => ({ ...current, session: sessionData.session }))
            setSessionLoading(false)
            return true
          }
        }
        const { data, error: anonymousError } = await signInAnonymouslyOnce(client)
        if (!active) return false
        if (anonymousError || !data.session) {
          setError(anonymousError?.message ?? 'Supabase did not return an anonymous visitor session.')
          setSessionLoading(false)
          return false
        }
        hasSession = true
        setSnapshot((current) => ({ ...current, session: data.session }))
        setSessionLoading(false)
        return true
      } catch {
        if (active) {
          setError('Could not establish a visitor session. Check that anonymous sign-ins are enabled, then reload the page.')
          setSessionLoading(false)
        }
        return false
      }
    }
    visitorSessionSetup.current = () => ensureAnonymousSession()

    const { data: { subscription } } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      hasSession = Boolean(nextSession)
      setSnapshot((current) => ({ ...current, session: nextSession }))
      setSessionLoading(Boolean(!nextSession && (event === 'SIGNED_OUT' || !sessionRestored.current)))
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
        if (sessionRestored.current) {
          signOutTimer = window.setTimeout(() => { void ensureAnonymousSession() }, 0)
        }
      } else if (event === 'SIGNED_IN') {
        try {
          window.sessionStorage.removeItem(recoveryStorageKey)
        } catch {
          // A normal sign-in must not reuse a previous recovery flow.
        }
        setRecoveryReady(false)
      }
    })
    void client.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return
      sessionRestored.current = true
      if (sessionError) {
        setError(sessionError.message)
        setSessionLoading(false)
        return
      }
      if (data.session) {
        hasSession = true
        setSnapshot((current) => ({ ...current, session: current.session ?? data.session }))
        setSessionLoading(false)
      } else if (hasSession) {
        setSessionLoading(false)
      } else {
        setSnapshot((current) => ({ ...current, session: null }))
        void ensureAnonymousSession(true)
      }
    }, () => {
      if (active) {
        setError('Unable to restore your sign-in session.')
        setSessionLoading(false)
      }
    })
    return () => {
      active = false
      visitorSessionSetup.current = async () => false
      if (signOutTimer !== undefined) window.clearTimeout(signOutTimer)
      subscription.unsubscribe()
    }
  }, [])

  const user = snapshot.session?.user ?? null
  const userId = user?.id
  const email = user?.email ?? null
  useEffect(() => {
    if (!supabaseClient || !userId) return
    let active = true
    void supabaseClient.from('profiles').select('role').eq('user_id', userId).maybeSingle().then(({ data, error: profileError }) => {
      if (!active) return
      const profileState = {
        profileUserId: userId,
        profileEmail: email,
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
        profileEmail: email,
        role: null,
        profileError: 'Your account permissions could not be loaded. Check your connection and retry.',
      }))
    })
    return () => { active = false }
  }, [userId, email])

  const profileMatchesSession = Boolean(userId)
    && snapshot.profileUserId === userId
    && snapshot.profileEmail === email
  const role = profileMatchesSession ? snapshot.role : null
  const profileLoading = Boolean(userId) && !profileMatchesSession

  const value = useMemo(() => ({
    user,
    role,
    loading: sessionLoading || profileLoading,
    configured: Boolean(supabaseClient),
    error: error || (profileMatchesSession ? snapshot.profileError : ''),
    notice,
    ensureVisitorSession: () => visitorSessionSetup.current(),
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
