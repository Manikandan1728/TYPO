import { Outlet, useLocation } from 'react-router-dom'
import { Header } from './Header'
import { Footer } from './Footer'
import { AuthProvider } from '../../features/auth/context/AuthContext'
import { ErrorBoundary } from './ErrorBoundary'

export function RootLayout() {
  const location = useLocation()

  return (
    <AuthProvider>
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">
          <ErrorBoundary key={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
        <Footer />
      </div>
    </AuthProvider>
  )
}
