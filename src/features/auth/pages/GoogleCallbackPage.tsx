import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { authApiClient } from '../services/authApiClient'

export function GoogleCallbackPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { handleGoogleAuth } = useAuth()

  const code = searchParams.get('code')
  const oauthError = searchParams.get('error')
  const state = searchParams.get('state')

  const [status, setStatus] = useState<'processing' | 'success' | 'error'>(() => {
    if (oauthError || !code) return 'error'
    return 'processing'
  })
  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    if (oauthError) return `Google sign-in was cancelled or encountered an error: ${oauthError}`
    if (!code) return 'Missing authorization code from Google.'
    return null
  })
  const [requiresLink, setRequiresLink] = useState(false)

  useEffect(() => {
    if (!code || oauthError) return

    let active = true
    const processAuth = async () => {
      try {
        const mode = sessionStorage.getItem('typo_oauth_mode') || 'login'
        sessionStorage.removeItem('typo_oauth_mode')

        if (mode === 'link') {
          await authApiClient.linkGoogle({ code })
          if (active) {
            setStatus('success')
            setTimeout(() => navigate('/settings', { replace: true }), 1200)
          }
        } else {
          await handleGoogleAuth({ code, state: state || undefined })
          if (active) {
            setStatus('success')
            setTimeout(() => navigate('/dashboard', { replace: true }), 1200)
          }
        }
      } catch (err: unknown) {
        if (active) {
          setStatus('error')
          const message = err instanceof Error ? err.message : 'Google authentication failed.'
          setErrorMessage(message)
          if (message.toLowerCase().includes('already exists') || message.toLowerCase().includes('log in with your password')) {
            setRequiresLink(true)
          }
        }
      }
    }

    processAuth()
    return () => {
      active = false
    }
  }, [code, oauthError, state, navigate, handleGoogleAuth])

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-md flex-col items-center rounded-3xl border border-subtle bg-surface p-8 text-center shadow-2xl">
        {status === 'processing' && (
          <div className="flex flex-col items-center gap-4 py-8">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-lime border-t-transparent" />
            <div className="flex flex-col gap-1">
              <h2 className="font-display text-xl font-bold text-white">Authenticating with Google</h2>
              <p className="font-body text-xs text-muted">Verifying your secure identity and creating your session...</p>
            </div>
          </div>
        )}

        {status === 'success' && (
          <div className="flex flex-col items-center gap-4 py-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-lime/20 text-lime">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="font-display text-xl font-bold text-white">Authentication Verified</h2>
              <p className="font-body text-xs text-muted">Redirecting you to your TYPO workspace...</p>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/20 text-rose-400">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="font-display text-xl font-bold text-white">Authentication Failed</h2>
              <p className="font-body text-xs text-rose-400/90">{errorMessage}</p>
            </div>

            <div className="mt-4 flex flex-col gap-2 w-full">
              {requiresLink ? (
                <Link
                  to="/login"
                  className="w-full rounded-xl bg-lime py-3 font-display text-xs font-bold uppercase tracking-wider text-midnight transition-transform hover:scale-[1.02]"
                >
                  Log In With Password to Link
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="w-full rounded-xl bg-surfaceElevated border border-subtle py-3 font-display text-xs font-bold uppercase tracking-wider text-white hover:border-lime/50"
                >
                  Return to Sign In
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
