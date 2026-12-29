import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

function configuredClient(): SupabaseClient<Database> | null {
  if (!url || !anonKey) return null
  try {
  const parsedUrl = new URL(url)
  const localHttp = parsedUrl.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsedUrl.hostname)
  if (parsedUrl.protocol !== 'https:' && !localHttp) return null
  return createClient<Database>(parsedUrl.toString(), anonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  })
  } catch {
  return null
  }
}

export const supabaseClient = configuredClient()

export const supabaseConfigured = Boolean(supabaseClient)
