import { useEffect, useState, useCallback, useRef, type ReactNode } from 'react'
import type { AuthUser, UserProfile, UserPreferences } from '../types/auth.types'
import { authApiClient } from '../services/authApiClient'
import { AuthContext } from './authContextDefinition'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [preferences, setPreferences] = useState<UserPreferences | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const authEpochRef = useRef(0)

  const refreshUser = useCallback(async () => {
    const epoch = ++authEpochRef.current
    try {
      const data = await authApiClient.getMe()
      if (authEpochRef.current === epoch) {
        setUser(data.user)
        setProfile(data.profile)
        setPreferences(data.preferences || null)
      }
    } catch {
      if (authEpochRef.current === epoch) {
        setUser(null)
        setProfile(null)
        setPreferences(null)
      }
    } finally {
      if (authEpochRef.current === epoch) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    let active = true
    const epoch = authEpochRef.current
    authApiClient
      .getMe()
      .then((data) => {
        if (active && authEpochRef.current === epoch) {
          setUser(data.user)
          setProfile(data.profile)
          setPreferences(data.preferences || null)
          setIsLoading(false)
        }
      })
      .catch(() => {
        if (active && authEpochRef.current === epoch) {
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
    authEpochRef.current += 1
    const data = await authApiClient.login(identifier, pass)
    setUser(data.user)
    setProfile(data.profile)
    setPreferences(data.preferences || null)
    setIsLoading(false)
  }, [])

  const register = useCallback(async (data: { email: string; username: string; displayName: string; password: string }) => {
    authEpochRef.current += 1
    const res = await authApiClient.register(data)
    setUser(res.user)
    setProfile(res.profile)
    setPreferences(res.preferences || null)
    setIsLoading(false)
  }, [])

  const logout = useCallback(async () => {
    authEpochRef.current += 1
    try {
      await authApiClient.logout()
    } finally {
      setUser(null)
      setProfile(null)
      setPreferences(null)
      setIsLoading(false)
    }
  }, [])

  const updateProfileState = useCallback(async (data: Partial<Pick<UserProfile, 'displayName' | 'avatar' | 'bio' | 'visibility'>>) => {
    const res = await authApiClient.updateProfile(data)
    setProfile(res.profile)
  }, [])

  const handleGoogleAuth = useCallback(async (data: { code?: string; idToken?: string; state?: string }) => {
    authEpochRef.current += 1
    const res = await authApiClient.googleCallback(data)
    setUser(res.user)
    setProfile(res.profile)
    setPreferences(res.preferences || null)
    setIsLoading(false)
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
