import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

export type AuthOperationResult =
  | { ok: true; signOutError?: string }
  | { ok: false; error: string }

export type RegistrationResult =
  | { ok: true; sessionCreated: boolean }
  | { ok: false; error: string }

export async function registerWithEmail(
  client: SupabaseClient<Database>,
  name: string,
  email: string,
  password: string,
  origin: string,
): Promise<RegistrationResult> {
  try {
    const emailRedirectTo = new URL('/auth/callback', origin).toString()
    const { data, error } = await client.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo,
        data: { full_name: name.trim() },
      },
    })
    return error
      ? { ok: false, error: error.message }
      : { ok: true, sessionCreated: Boolean(data.session) }
  } catch {
    return { ok: false, error: 'Unable to create your account. Check your connection and try again.' }
  }
}

export async function requestPasswordReset(
  client: SupabaseClient<Database>,
  email: string,
  origin: string,
): Promise<AuthOperationResult> {
  try {
    const redirectTo = new URL('/reset-password', origin).toString()
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo })
    return error ? { ok: false, error: error.message } : { ok: true }
  } catch {
    return { ok: false, error: 'Unable to send a password reset email. Check your connection and try again.' }
  }
}

export async function updateRecoveredPassword(
  client: SupabaseClient<Database>,
  password: string,
): Promise<AuthOperationResult> {
  try {
    const { error } = await client.auth.updateUser({ password })
    if (error) return { ok: false, error: error.message }

    const { error: signOutError } = await client.auth.signOut({ scope: 'local' })
    return signOutError
      ? { ok: true, signOutError: 'Your password was updated, but this device could not sign out automatically. Please sign out after returning.' }
      : { ok: true }
  } catch {
    return { ok: false, error: 'Unable to update your password. The recovery link may have expired; request a new one and try again.' }
  }
}
