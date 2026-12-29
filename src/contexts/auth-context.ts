import { createContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import type { UserRole } from '../types/database'

export interface AuthContextValue {
  user: User | null
  role: UserRole | null
  loading: boolean
  configured: boolean
  error: string
  notice: string
  signIn: (email: string, password: string) => Promise<boolean>
  signUp: (name: string, email: string, password: string) => Promise<boolean>
  requestPasswordReset: (email: string) => Promise<boolean>
  updatePassword: (password: string) => Promise<boolean>
  recoveryReady: boolean
  recoveryError: string
  signOut: () => Promise<boolean>
}

export interface AuthSnapshot {
  session: Session | null
  profileUserId: string | null
  profileEmailConfirmation: string | null
  role: UserRole | null
  profileError: string
}

export const AuthContext = createContext<AuthContextValue | null>(null)
