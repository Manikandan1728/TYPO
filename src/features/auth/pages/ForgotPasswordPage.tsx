import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { authApiClient } from '../services/authApiClient'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      await authApiClient.forgotPassword(email)
      setSubmitted(true)
    } catch (err: any) {
      setError(err.message || 'Failed to submit request.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-subtle bg-surface p-8 shadow-2xl">
        <div className="mb-6 flex flex-col gap-2">
          <span className="font-mono text-xs uppercase tracking-widest text-lime">Account Recovery</span>
          <h1 className="font-display text-2xl font-bold text-white">Reset Password</h1>
          <p className="text-xs text-muted">
            Enter the email address registered with your account to receive instructions.
          </p>
        </div>

        {submitted ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-lime/30 bg-lime/10 p-4 text-xs text-lime">
              If an account with that email exists, reset instructions have been dispatched. In local development, check server console output.
            </div>
            <Link
              to="/login"
              className="w-full rounded-xl bg-surfaceElevated border border-subtle py-2.5 text-center font-display text-xs font-bold uppercase tracking-wider text-muted hover:text-white transition-colors"
            >
              Return to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-400">
                {error}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="forgot-email" className="font-mono text-xs text-muted">
                Email Address
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.com"
                className="w-full rounded-xl border border-subtle bg-midnight px-4 py-2.5 font-body text-sm text-white placeholder-muted/40 focus:border-lime focus:outline-none focus:ring-1 focus:ring-lime"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 w-full rounded-xl bg-lime py-3 font-display text-xs font-bold uppercase tracking-wider text-midnight transition-transform hover:scale-[1.02] disabled:opacity-50"
            >
              {isSubmitting ? 'Sending Request...' : 'Send Reset Instructions'}
            </button>

            <Link
              to="/login"
              className="text-center text-xs text-muted hover:text-white transition-colors"
            >
              Back to Login
            </Link>
          </form>
        )}
      </div>
    </div>
  )
}
