import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from './AuthContext'
import { useAuth } from './useAuth'

const mocks = vi.hoisted(() => ({
  onAuthStateChange: vi.fn(),
  getSession: vi.fn(),
  signInAnonymously: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  from: vi.fn(),
  profileRole: 'user',
}))

vi.mock('../services/supabase', () => ({
  supabaseClient: {
    auth: {
      onAuthStateChange: mocks.onAuthStateChange,
      getSession: mocks.getSession,
      signInAnonymously: mocks.signInAnonymously,
      signInWithPassword: mocks.signInWithPassword,
      signOut: mocks.signOut,
      resetPasswordForEmail: mocks.resetPasswordForEmail,
      updateUser: mocks.updateUser,
    },
    from: mocks.from,
  },
}))

let authListener: ((event: AuthChangeEvent, session: Session | null) => void) | null = null

function makeSession(userId: string, isAnonymous: boolean): Session {
  return {
    access_token: `access-${userId}`,
    refresh_token: `refresh-${userId}`,
    token_type: 'bearer',
    expires_in: 3600,
    user: {
      id: userId,
      app_metadata: { provider: isAnonymous ? 'anonymous' : 'email', providers: [isAnonymous ? 'anonymous' : 'email'] },
      user_metadata: {},
      aud: 'authenticated',
      created_at: '2026-12-29T00:00:00.000Z',
      is_anonymous: isAnonymous,
    },
  } as Session
}

function AuthProbe() {
  const auth = useAuth()
  return <>
    <output data-testid="user-id">{auth.user?.id ?? 'none'}</output>
    <output data-testid="role">{auth.role ?? 'none'}</output>
    {auth.error && <p role="alert">{auth.error}</p>}
    <button onClick={() => void auth.ensureVisitorSession()}>Start visitor session</button>
    <button onClick={() => void auth.signIn('saishahanda23@gmail.com', 'secure-password')}>Admin login</button>
    <button onClick={() => void auth.signOut()}>Sign out</button>
  </>
}

describe('anonymous and administrator auth sessions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authListener = null
    mocks.profileRole = 'user'
    mocks.onAuthStateChange.mockImplementation((callback: (event: AuthChangeEvent, session: Session | null) => void) => {
      authListener = callback
      return { data: { subscription: { unsubscribe: vi.fn() } } }
    })
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null })
    mocks.signInAnonymously.mockResolvedValue({ data: { session: makeSession('visitor-1', true) }, error: null })
    mocks.signOut.mockResolvedValue({ error: null })
    mocks.from.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () => Promise.resolve({ data: { role: mocks.profileRole }, error: null }),
        }),
      }),
    }))
  })

  it('creates an anonymous authenticated session when no session exists', async () => {
    render(<AuthProvider><AuthProbe /></AuthProvider>)

    await waitFor(() => expect(screen.getByTestId('user-id')).toHaveTextContent('visitor-1'))
    expect(mocks.signInAnonymously).toHaveBeenCalledOnce()
    await waitFor(() => expect(screen.getByTestId('role')).toHaveTextContent('user'))
  })

  it('restores a persisted anonymous visitor session without creating another identity', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: makeSession('visitor-restored', true) }, error: null })
    render(<AuthProvider><AuthProbe /></AuthProvider>)

    await waitFor(() => expect(screen.getByTestId('user-id')).toHaveTextContent('visitor-restored'))
    expect(mocks.signInAnonymously).not.toHaveBeenCalled()
  })

  it('restores an existing administrator session without replacing it anonymously', async () => {
    mocks.profileRole = 'admin'
    mocks.getSession.mockResolvedValue({ data: { session: makeSession('admin-1', false) }, error: null })
    render(<AuthProvider><AuthProbe /></AuthProvider>)

    await waitFor(() => expect(screen.getByTestId('user-id')).toHaveTextContent('admin-1'))
    await waitFor(() => expect(screen.getByTestId('role')).toHaveTextContent('admin'))
    expect(mocks.signInAnonymously).not.toHaveBeenCalled()
  })

  it('signs the administrator in through Supabase Auth and reads the database role', async () => {
    mocks.profileRole = 'user'
    mocks.from.mockImplementation(() => ({
      select: () => ({
        eq: (_column: string, userId: string) => ({
          maybeSingle: () => Promise.resolve({
            data: { role: userId === 'admin-2' ? 'admin' : 'user' },
            error: null,
          }),
        }),
      }),
    }))
    mocks.signInWithPassword.mockImplementation(async () => {
      authListener?.('SIGNED_IN', makeSession('admin-2', false))
      return { error: null }
    })
    render(<AuthProvider><AuthProbe /></AuthProvider>)
    await waitFor(() => expect(screen.getByTestId('user-id')).toHaveTextContent('visitor-1'))

    fireEvent.click(screen.getByRole('button', { name: 'Admin login' }))

    await waitFor(() => expect(screen.getByTestId('user-id')).toHaveTextContent('admin-2'))
    await waitFor(() => expect(screen.getByTestId('role')).toHaveTextContent('admin'))
    expect(mocks.signInWithPassword).toHaveBeenCalledWith({
      email: 'saishahanda23@gmail.com',
      password: 'secure-password',
    })
  })

  it('starts a new anonymous visitor session after the administrator signs out', async () => {
    mocks.profileRole = 'admin'
    mocks.getSession
      .mockResolvedValueOnce({ data: { session: makeSession('admin-1', false) }, error: null })
      .mockResolvedValue({ data: { session: null }, error: null })
    mocks.signOut.mockImplementation(async () => {
      authListener?.('SIGNED_OUT', null)
      return { error: null }
    })
    render(<AuthProvider><AuthProbe /></AuthProvider>)
    await waitFor(() => expect(screen.getByTestId('user-id')).toHaveTextContent('admin-1'))

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))

    await waitFor(() => expect(screen.getByTestId('user-id')).toHaveTextContent('visitor-1'))
    expect(mocks.signInAnonymously).toHaveBeenCalledOnce()
  })

  it('reports anonymous-session setup errors instead of enabling unauthenticated writes', async () => {
    mocks.signInAnonymously.mockResolvedValue({
      data: { session: null },
      error: { message: 'Anonymous sign-ins are disabled' },
    })
    render(<AuthProvider><AuthProbe /></AuthProvider>)

    expect(await screen.findByRole('alert')).toHaveTextContent('Anonymous sign-ins are disabled')
    expect(screen.getByTestId('user-id')).toHaveTextContent('none')
  })

  it('lets a visitor retry anonymous session setup from the review action', async () => {
    mocks.signInAnonymously
      .mockResolvedValueOnce({ data: { session: null }, error: { message: 'Temporary auth error' } })
      .mockResolvedValueOnce({ data: { session: makeSession('visitor-1', true) }, error: null })
    render(<AuthProvider><AuthProbe /></AuthProvider>)
    expect(await screen.findByRole('alert')).toHaveTextContent('Temporary auth error')

    fireEvent.click(screen.getByRole('button', { name: 'Start visitor session' }))

    await waitFor(() => expect(screen.getByTestId('user-id')).toHaveTextContent('visitor-1'))
    expect(mocks.signInAnonymously).toHaveBeenCalledTimes(2)
  })
})
