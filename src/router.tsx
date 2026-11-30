import { createBrowserRouter } from 'react-router-dom'
import { RootLayout } from './components/layout/RootLayout'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProtectedRoute } from './features/auth/components/ProtectedRoute'

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      {
        path: 'writing',
        lazy: async () => {
          const { WritingStudioPage } = await import('./pages/WritingStudioPage')
          return { Component: WritingStudioPage }
        },
      },
      {
        path: 'writing/arena',
        lazy: async () => {
          const { WritingArenaPage } = await import('./pages/WritingArenaPage')
          return { Component: WritingArenaPage }
        },
      },
      {
        path: 'arena',
        lazy: async () => {
          const { TypingArenaPage } = await import('./pages/TypingArenaPage')
          return { Component: TypingArenaPage }
        },
      },
      {
        path: 'multiplayer',
        lazy: async () => {
          const { MultiplayerEntryPage } = await import('./pages/MultiplayerEntryPage')
          return { Component: MultiplayerEntryPage }
        },
      },
      {
        path: 'garage',
        lazy: async () => {
          const { GaragePage } = await import('./pages/GaragePage')
          return { Component: GaragePage }
        },
      },
      {
        path: 'analytics',
        lazy: async () => {
          const { PerformanceLabPage } = await import('./pages/PerformanceLabPage')
          return {
            Component: () => (
              <ProtectedRoute>
                <PerformanceLabPage />
              </ProtectedRoute>
            ),
          }
        },
      },
      {
        path: 'leaderboards',
        lazy: async () => {
          const { LeaderboardsPage } = await import('./pages/LeaderboardsPage')
          return {
            Component: () => (
              <ProtectedRoute>
                <LeaderboardsPage />
              </ProtectedRoute>
            ),
          }
        },
      },
      {
        path: 'login',
        lazy: async () => {
          const { LoginPage } = await import('./features/auth/pages/LoginPage')
          return { Component: LoginPage }
        },
      },
      {
        path: 'register',
        lazy: async () => {
          const { RegisterPage } = await import('./features/auth/pages/RegisterPage')
          return { Component: RegisterPage }
        },
      },
      {
        path: 'auth/google/callback',
        lazy: async () => {
          const { GoogleCallbackPage } = await import('./features/auth/pages/GoogleCallbackPage')
          return { Component: GoogleCallbackPage }
        },
      },
      {
        path: 'forgot-password',
        lazy: async () => {
          const { ForgotPasswordPage } = await import('./features/auth/pages/ForgotPasswordPage')
          return { Component: ForgotPasswordPage }
        },
      },
      {
        path: 'reset-password',
        lazy: async () => {
          const { ResetPasswordPage } = await import('./features/auth/pages/ResetPasswordPage')
          return { Component: ResetPasswordPage }
        },
      },
      {
        path: 'dashboard',
        lazy: async () => {
          const { DashboardPage } = await import('./pages/DashboardPage')
          return {
            Component: () => (
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            ),
          }
        },
      },
      {
        path: 'friends',
        lazy: async () => {
          const { FriendsPage } = await import('./pages/FriendsPage')
          return {
            Component: () => (
              <ProtectedRoute>
                <FriendsPage />
              </ProtectedRoute>
            ),
          }
        },
      },
      {
        path: 'settings',
        lazy: async () => {
          const { SettingsPage } = await import('./pages/SettingsPage')
          return {
            Component: () => (
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            ),
          }
        },
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
