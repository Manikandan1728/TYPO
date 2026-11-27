import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApiClient } from '../services/authApiClient'

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const tokenFromUrl = searchParams.get('token') || ''
  const navigate = useNavigate()

  const [token, setToken] = useState(tokenFromUrl)
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isPasswordValid = newPassword.length >= 15

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isPasswordValid) {
      setError('Password must be at least 15 characters long.')
      return
    }

    setError(null)
    setIsSubmitting(true)

    try {
      await authApiClient.resetPassword(token, newPassword)
      setSuccess(true)
      setTimeout(() => navigate('/login'), 2500)
    } catch (err: any) {
      setError(err.message || 'Failed to reset password. Token may be expired.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-subtle bg-surface p-8 shadow-2xl">
        <div className="mb-6 flex flex-col gap-2">
          <span className="font-mono text-xs uppercase tracking-widest text-lime">Set New Password</span>
          <h1 className="font-display text-2xl font-bold text-white">Create Passphrase</h1>
          <p className="text-xs text-muted">Enter your verification token and your new 15+ character password.</p>
        </div>

        {success ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-lime/30 bg-lime/10 p-4 text-xs text-lime">
              Password has been updated! Redirecting to login...
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-400">
                {error}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reset-token" className="font-mono text-xs text-muted">
                Reset Token
              </label>
              <input
                id="reset-token"
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste token received in instructions"
                className="w-full rounded-xl border border-subtle bg-midnight px-4 py-2.5 font-body text-sm text-white placeholder-muted/40 focus:border-lime focus:outline-none focus:ring-1 focus:ring-lime"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="reset-new-password" className="font-mono text-xs text-muted">
                  New Passphrase (15+ chars)
                </label>
                <span className={`font-mono text-[11px] ${isPasswordValid ? 'text-lime' : 'text-muted'}`}>
                  {newPassword.length} / 15 chars
                </span>
              </div>
              <input
                id="reset-new-password"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="A-super-strong-passphrase-2026"
                className="w-full rounded-xl border border-subtle bg-midnight px-4 py-2.5 font-body text-sm text-white placeholder-muted/40 focus:border-lime focus:outline-none focus:ring-1 focus:ring-lime"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !isPasswordValid}
              className="mt-2 w-full rounded-xl bg-lime py-3 font-display text-xs font-bold uppercase tracking-wider text-midnight transition-transform hover:scale-[1.02] disabled:opacity-50"
            >
              {isSubmitting ? 'Updating Password...' : 'Save New Password'}
            </button>

            <Link to="/login" className="text-center text-xs text-muted hover:text-white transition-colors">
              Cancel
            </Link>
          </form>
        )}
      </div>
    </div>
  )
}
