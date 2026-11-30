import { useEffect, useState, useCallback, type ReactNode } from 'react'
import type { AuthUser, UserProfile, UserPreferences } from '../types/auth.types'
import { authApiClient } from '../services/authApiClient'
import { AuthContext } from './authContextDefinition'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [preferences, setPreferences] = useState<UserPreferences | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    try {
      const data = await authApiClient.getMe()
      setUser(data.user)
      setProfile(data.profile)
      setPreferences(data.preferences || null)
    } catch {
      setUser(null)
      setProfile(null)
      setPreferences(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    authApiClient
      .getMe()
      .then((data) => {
        if (active) {
          setUser(data.user)
          setProfile(data.profile)
          setPreferences(data.preferences || null)
          setIsLoading(false)
        }
      })
      .catch(() => {
        if (active) {
          setUser(null)
          setProfile(null)
          setPreferences(null)
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (identifier: string, pass: string) => {
    const data = await authApiClient.login(identifier, pass)
    setUser(data.user)
    setProfile(data.profile)
    setPreferences(data.preferences || null)
  }, [])

  const register = useCallback(async (data: { email: string; username: string; displayName: string; password: string }) => {
    const res = await authApiClient.register(data)
    setUser(res.user)
    setProfile(res.profile)
    setPreferences(res.preferences || null)
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApiClient.logout()
    } finally {
      setUser(null)
      setProfile(null)
      setPreferences(null)
    }
  }, [])

  const updateProfileState = useCallback(async (data: Partial<Pick<UserProfile, 'displayName' | 'avatar' | 'bio' | 'visibility'>>) => {
    const res = await authApiClient.updateProfile(data)
    setProfile(res.profile)
  }, [])

  const handleGoogleAuth = useCallback(async (data: { code?: string; idToken?: string; state?: string }) => {
    const res = await authApiClient.googleCallback(data)
    setUser(res.user)
    setProfile(res.profile)
    setPreferences(res.preferences || null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        preferences,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        register,
        logout,
        refreshUser,
        updateProfileState,
        handleGoogleAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
