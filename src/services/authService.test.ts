import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import { registerWithEmail, requestPasswordReset, updateRecoveredPassword } from './authService'
import type { Database } from '../types/database'

describe('password recovery auth service', () => {
  it('registers with the current origin callback and descriptive name metadata', async () => {
    const signUp = vi.fn().mockResolvedValue({ data: { session: null }, error: null })
    const client = { auth: { signUp } } as unknown as SupabaseClient<Database>

    await expect(registerWithEmail(client, ' Learner Name ', ' learner@example.com ', 'secure-password', 'http://localhost:5173'))
      .resolves.toEqual({ ok: true, sessionCreated: false })
    expect(signUp).toHaveBeenCalledWith({
      email: 'learner@example.com',
      password: 'secure-password',
      options: {
        emailRedirectTo: 'http://localhost:5173/auth/callback',
        data: { full_name: 'Learner Name' },
      },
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
