import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { GoogleSignInButton } from '../components/GoogleSignInButton'

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isPasswordValid = password.length >= 15

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isPasswordValid) {
      setError('Password must be at least 15 characters long for security.')
      return
    }

    setError(null)
    setIsSubmitting(true)

    try {
      await register({ email, username, displayName, password })
      navigate('/dashboard', { replace: true })
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please try again.')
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
            <span className="font-mono text-xs uppercase tracking-widest text-lime">New Account</span>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
              Join the craft. Lead the pack.
            </h1>
            <p className="font-body text-sm leading-relaxed text-muted">
              Create your profile to save essays, track keyboard weakness heatmaps, earn personal bests, and connect with fellow writers and racers.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-subtle bg-midnight/50 p-4">
            <span className="font-mono text-xs font-semibold text-white">Password Security Standard</span>
            <p className="text-xs leading-relaxed text-muted/80">
              TYPO uses Argon2id hashing and requires a minimum 15-character passphrase. Passphrases like{' '}
              <span className="font-mono text-lime/80">&quot;racing-circuit-midnight-2026&quot;</span> are easier to remember and provide superior entropy.
            </p>
          </div>
        </div>

        {/* Right Side: Registration Form */}
        <div className="flex flex-col justify-center p-8 sm:p-10">
          <div className="mb-6 flex flex-col gap-1">
            <h2 className="font-display text-2xl font-bold text-white">Create Account</h2>
            <p className="text-xs text-muted">Register to unlock cloud synchronization and social features</p>
          </div>

          {error && (
            <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-400">
              {error}
            </div>
          )}

          {/* Google OAuth Quick Sign Up */}
          <div className="mb-6 flex flex-col gap-4">
            <GoogleSignInButton
              mode="register"
              label="Sign up with Google"
              disabled={isSubmitting}
              onError={(msg) => setError(msg)}
            />
            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-subtle" />
              <span className="absolute bg-surface px-3 font-mono text-[10px] uppercase tracking-wider text-muted">
                Or with email
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1">
              <label htmlFor="reg-email" className="font-mono text-xs text-muted">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.com"
                className="w-full rounded-xl border border-subtle bg-midnight px-4 py-2 font-body text-sm text-white placeholder-muted/40 focus:border-lime focus:outline-none focus:ring-1 focus:ring-lime"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="reg-username" className="font-mono text-xs text-muted">
                  Username
                </label>
                <input
                  id="reg-username"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="alex_racer"
                  className="w-full rounded-xl border border-subtle bg-midnight px-4 py-2 font-body text-sm text-white placeholder-muted/40 focus:border-lime focus:outline-none focus:ring-1 focus:ring-lime"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="reg-name" className="font-mono text-xs text-muted">
                  Display Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Racer"
                  className="w-full rounded-xl border border-subtle bg-midnight px-4 py-2 font-body text-sm text-white placeholder-muted/40 focus:border-lime focus:outline-none focus:ring-1 focus:ring-lime"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label htmlFor="reg-password" className="font-mono text-xs text-muted">
                  Passphrase (15+ chars)
                </label>
                <span className={`font-mono text-[11px] ${isPasswordValid ? 'text-lime' : 'text-muted'}`}>
                  {password.length} / 15 chars
                </span>
              </div>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="A-secure-memorable-passphrase-2026"
                  className="w-full rounded-xl border border-subtle bg-midnight px-4 py-2 font-body text-sm text-white placeholder-muted/40 focus:border-lime focus:outline-none focus:ring-1 focus:ring-lime"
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
              disabled={isSubmitting || !isPasswordValid}
              className="mt-3 w-full rounded-xl bg-lime py-3 font-display text-xs font-bold uppercase tracking-wider text-midnight transition-transform hover:scale-[1.02] disabled:opacity-50"
            >
              {isSubmitting ? 'Creating Profile...' : 'Complete Registration'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-muted">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-lime hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
