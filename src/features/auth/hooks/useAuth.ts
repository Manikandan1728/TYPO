import { useContext } from 'react'
import { AuthContext, type AuthContextValue } from '../context/authContextDefinition'

const defaultGuestAuth: AuthContextValue = {
  user: null,
  profile: null,
  preferences: null,
  isAuthenticated: false,
  isLoading: false,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
  updateProfileState: async () => {},
  handleGoogleAuth: async () => {},
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  return ctx ?? defaultGuestAuth
}
