import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { LoginPage } from '../src/features/auth/pages/LoginPage'
import { RegisterPage } from '../src/features/auth/pages/RegisterPage'
import { ProtectedRoute } from '../src/features/auth/components/ProtectedRoute'
import { AuthContext } from '../src/features/auth/context/authContextDefinition'

describe('Frontend Authentication UI & Flow Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders login form and accepts username and password input', () => {
    const mockLogin = vi.fn()
    render(
      <AuthContext.Provider
        value={{
          user: null,
          profile: null,
          preferences: null,
          isAuthenticated: false,
          isLoading: false,
          login: mockLogin,
          register: vi.fn(),
          logout: vi.fn(),
          handleGoogleAuth: vi.fn(),
          refreshUser: vi.fn(),
          updateProfileState: vi.fn(),
        }}
      >
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByRole('heading', { name: /sign in/i })).toBeDefined()
    const loginInput = screen.getByLabelText(/email or username/i)
    const passwordInput = screen.getByLabelText(/password/i)

    fireEvent.change(loginInput, { target: { value: 'alex_racer' } })
    fireEvent.change(passwordInput, { target: { value: 'SuperSecret12345!' } })

    expect((loginInput as HTMLInputElement).value).toBe('alex_racer')
    expect((passwordInput as HTMLInputElement).value).toBe('SuperSecret12345!')
  })

  it('enforces 15+ character passphrase requirement on registration', () => {
    render(
      <AuthContext.Provider
        value={{
          user: null,
          profile: null,
          preferences: null,
          isAuthenticated: false,
          isLoading: false,
          login: vi.fn(),
          register: vi.fn(),
          logout: vi.fn(),
          handleGoogleAuth: vi.fn(),
          refreshUser: vi.fn(),
          updateProfileState: vi.fn(),
        }}
      >
        <MemoryRouter>
          <RegisterPage />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    const submitBtn = screen.getByRole('button', { name: /complete registration/i })
    expect((submitBtn as HTMLButtonElement).disabled).toBe(true)

    const passwordInput = screen.getByLabelText(/passphrase/i)

    // Type 10 chars (below 15 threshold)
    fireEvent.change(passwordInput, { target: { value: 'Short12345' } })
    expect((submitBtn as HTMLButtonElement).disabled).toBe(true)

    // Type 16 chars (meets threshold)
    fireEvent.change(passwordInput, { target: { value: 'GrandPrixRacer2026!' } })
    expect((submitBtn as HTMLButtonElement).disabled).toBe(false)
  })

  it('guards protected routes and redirects unauthenticated users without loop', () => {
    render(
      <AuthContext.Provider
        value={{
          user: null,
          profile: null,
          preferences: null,
          isAuthenticated: false,
          isLoading: false,
          login: vi.fn(),
          register: vi.fn(),
          logout: vi.fn(),
          handleGoogleAuth: vi.fn(),
          refreshUser: vi.fn(),
          updateProfileState: vi.fn(),
        }}
      >
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <div data-testid="protected-content">Secret Dashboard</div>
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<div data-testid="login-redirect">Login Destination</div>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    // Protected content should not be rendered, login destination rendered
    expect(screen.queryByTestId('protected-content')).toBeNull()
    expect(screen.getByTestId('login-redirect')).toBeDefined()
  })

  it('renders protected content when user is authenticated', () => {
    render(
      <AuthContext.Provider
        value={{
          user: { id: 'u1', email: 'test@wordpace.com', createdAt: new Date().toISOString() },
          profile: {
            id: 'p1',
            userId: 'u1',
            username: 'test_driver',
            displayName: 'Test Driver',
            avatar: 'avatar-cyber-lime',
            bio: '',
            visibility: 'PUBLIC',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          preferences: null,
          isAuthenticated: true,
          isLoading: false,
          login: vi.fn(),
          register: vi.fn(),
          logout: vi.fn(),
          handleGoogleAuth: vi.fn(),
          refreshUser: vi.fn(),
          updateProfileState: vi.fn(),
        }}
      >
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <div data-testid="protected-content">Secret Dashboard</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByTestId('protected-content')).toBeDefined()
    expect(screen.getByText('Secret Dashboard')).toBeDefined()
  })
})
