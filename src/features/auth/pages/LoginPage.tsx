import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { GoogleSignInButton } from '../components/GoogleSignInButton'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as any)?.from?.pathname || '/dashboard'

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      await login(identifier, password)
      navigate(from, { replace: true })
    } catch (err: any) {
      setError(err.message || 'Login failed. Please verify your credentials.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-subtle bg-surface shadow-2xl md:grid-cols-2">
        {/* Left Side: Brand Editorial Banner */}
        <div className="relative flex flex-col justify-between border-b border-subtle bg-surfaceElevated p-8 md:border-b-0 md:border-r">
          <div className="flex flex-col gap-3">
            <span className="font-mono text-xs uppercase tracking-widest text-lime">TYPO Account</span>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
              Write. Type. Compete.
            </h1>
            <p className="font-body text-sm leading-relaxed text-muted">
              Sign in to sync your essays across devices, maintain verified personal records, and race against friends.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-2 rounded-2xl border border-subtle bg-midnight/50 p-4">
            <span className="font-mono text-xs text-muted">Guest mode available</span>
            <p className="text-xs text-muted/80">
              Want to practice without an account?{' '}
              <Link to="/writing" className="font-semibold text-lime hover:underline">
                Open Writing Studio
              </Link>{' '}
              or{' '}
              <Link to="/arena" className="font-semibold text-lime hover:underline">
                Enter Typing Arena
              </Link>
              .
            </p>
          </div>
        </div>

        {/* Right Side: Login Form */}
        <div className="flex flex-col justify-center p-8 sm:p-10">
          <div className="mb-6 flex flex-col gap-1">
            <h2 className="font-display text-2xl font-bold text-white">Sign In</h2>
            <p className="text-xs text-muted">Enter your email or username to access your dashboard</p>
          </div>

          {error && (
            <div className={`mb-6 rounded-xl border p-3.5 text-xs ${
              error.toLowerCase().includes('rate limit') || error.toLowerCase().includes('wait')
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-400'
            }`}>
              <div className="flex items-start gap-2">
                <span className="font-semibold">{error.toLowerCase().includes('rate limit') || error.toLowerCase().includes('wait') ? 'Rate Limit Notice:' : 'Login Notice:'}</span>
                <span>{error}</span>
              </div>
            </div>
          )}

          {/* Google OAuth Quick Sign In */}
          <div className="mb-6 flex flex-col gap-4">
            <GoogleSignInButton
              mode="login"
              label="Continue with Google"
              disabled={isSubmitting}
              onError={(msg) => setError(msg)}
            />
            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-subtle" />
              <span className="absolute bg-surface px-3 font-mono text-[10px] uppercase tracking-wider text-muted">
                Or with credentials
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-identifier" className="font-mono text-xs text-muted">
                Email or Username
              </label>
              <input
                id="login-identifier"
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="alex_racer or alex@example.com"
                className="w-full rounded-xl border border-subtle bg-midnight px-4 py-2.5 font-body text-sm text-white placeholder-muted/40 focus:border-lime focus:outline-none focus:ring-1 focus:ring-lime"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="font-mono text-xs text-muted">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs text-muted hover:text-white transition-colors">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="•••••••••••••••"
                  className="w-full rounded-xl border border-subtle bg-midnight px-4 py-2.5 font-body text-sm text-white placeholder-muted/40 focus:border-lime focus:outline-none focus:ring-1 focus:ring-lime"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-white"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 w-full rounded-xl bg-lime py-3 font-display text-xs font-bold uppercase tracking-wider text-midnight transition-transform hover:scale-[1.02] disabled:opacity-50"
            >
              {isSubmitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-8 text-center text-xs text-muted">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-lime hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
