import { createContext } from 'react'
import type { AuthUser, UserProfile, UserPreferences } from '../types/auth.types'

export interface AuthContextValue {
  user: AuthUser | null
  profile: UserProfile | null
  preferences: UserPreferences | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (login: string, pass: string) => Promise<void>
  register: (data: { email: string; username: string; displayName: string; password: string }) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  updateProfileState: (data: Partial<Pick<UserProfile, 'displayName' | 'avatar' | 'bio' | 'visibility'>>) => Promise<void>
  handleGoogleAuth: (data: { code?: string; idToken?: string; state?: string }) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
