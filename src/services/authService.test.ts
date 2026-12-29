import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import { registerWithEmail, requestPasswordReset, updateRecoveredPassword } from './authService'
import type { Database } from '../types/database'

describe('email and password auth service', () => {
  it('creates an authenticated account with descriptive name metadata', async () => {
    const signUp = vi.fn().mockResolvedValue({ data: { session: { access_token: 'session-token' } }, error: null })
    const client = { auth: { signUp } } as unknown as SupabaseClient<Database>

    await expect(registerWithEmail(client, ' Learner Name ', ' learner@example.com ', 'secure-password'))
      .resolves.toEqual({ ok: true })
    expect(signUp).toHaveBeenCalledWith({
      email: 'learner@example.com',
      password: 'secure-password',
      options: {
        data: { full_name: 'Learner Name' },
      },
    })
  })

  it('does not report signup success without an authenticated session', async () => {
    const signUp = vi.fn().mockResolvedValue({ data: { session: null }, error: null })
    const client = { auth: { signUp } } as unknown as SupabaseClient<Database>

    await expect(registerWithEmail(client, 'Learner Name', 'learner@example.com', 'secure-password'))
      .resolves.toEqual({
        ok: false,
        error: 'Your account was created, but automatic sign-in did not complete. Please sign in.',
      })
  })

  it('sends a reset email to the dedicated reset page', async () => {
    const resetPasswordForEmail = vi.fn().mockResolvedValue({ error: null })
    const client = { auth: { resetPasswordForEmail } } as unknown as SupabaseClient<Database>

    await expect(requestPasswordReset(client, ' learner@example.com ', 'https://school.example'))
      .resolves.toEqual({ ok: true })
    expect(resetPasswordForEmail).toHaveBeenCalledWith('learner@example.com', {
      redirectTo: 'https://school.example/reset-password',
    })
  })

  it('surfaces reset-email errors', async () => {
    const client = {
      auth: { resetPasswordForEmail: vi.fn().mockResolvedValue({ error: { message: 'Email service unavailable' } }) },
    } as unknown as SupabaseClient<Database>

    await expect(requestPasswordReset(client, 'learner@example.com', 'https://school.example'))
      .resolves.toEqual({ ok: false, error: 'Email service unavailable' })
  })

  it('updates only the password through Supabase Auth and signs out locally', async () => {
    const updateUser = vi.fn().mockResolvedValue({ error: null })
    const signOut = vi.fn().mockResolvedValue({ error: null })
    const client = { auth: { updateUser, signOut } } as unknown as SupabaseClient<Database>

    await expect(updateRecoveredPassword(client, 'a-secure-password')).resolves.toEqual({ ok: true })
    expect(updateUser).toHaveBeenCalledWith({ password: 'a-secure-password' })
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' })
  })

  it('returns Supabase errors instead of claiming reset success', async () => {
    const client = {
      auth: {
        updateUser: vi.fn().mockResolvedValue({ error: { message: 'Recovery token expired' } }),
        signOut: vi.fn(),
      },
    } as unknown as SupabaseClient<Database>

    await expect(updateRecoveredPassword(client, 'a-secure-password'))
      .resolves.toEqual({ ok: false, error: 'Recovery token expired' })
  })
})
