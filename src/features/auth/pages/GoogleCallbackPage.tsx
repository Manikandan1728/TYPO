import { useEffect, useState, useRef, useCallback } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { authApiClient } from '../services/authApiClient'

// Module-level deduplication cache to ensure authorization codes are only redeemed once across StrictMode remounts
const inFlightClientExchanges = new Map<string, Promise<{ success: boolean; mode: string }>>()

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

  const [errorTitle, setErrorTitle] = useState<string>('Authentication Failed')
  const [requiresLink, setRequiresLink] = useState(false)
  const [oauthMode] = useState<'signin' | 'link'>(() => {
    return (sessionStorage.getItem('typo_oauth_mode') as 'signin' | 'link') || 'signin'
  })
  const isProcessedRef = useRef(false)
  const hasNavigatedRef = useRef(false)
  const isTimedOutRef = useRef(false)

  // Navigation helper that guards against duplicate navigations
  const safeNavigate = useCallback((destination: string) => {
    if (hasNavigatedRef.current) return
    hasNavigatedRef.current = true
    navigate(destination, { replace: true })
  }, [navigate])

  // Safety Timeout: Bounded at 10 seconds to prevent infinite spinners
  useEffect(() => {
    if (status !== 'processing') return
    const timeoutTimer = setTimeout(() => {
      if (status === 'processing' && !hasNavigatedRef.current) {
        isTimedOutRef.current = true
        setStatus('error')
        setErrorTitle('Authentication Timed Out')
        setErrorMessage('The authentication request took too long to complete. Please try signing in again.')
      }
    }, 10000)

    return () => clearTimeout(timeoutTimer)
  }, [status])

  useEffect(() => {
    // If no code, or error, or already submitted, do not trigger exchange
    if (!code || oauthError || isProcessedRef.current) return
    isProcessedRef.current = true

    // Remove sensitive callback parameters from browser URL to prevent accidental resubmission
    try {
      window.history.replaceState({}, '', window.location.pathname)
    } catch {
      // Non-critical if history API fails
    }

    const doExchange = async (): Promise<{ success: boolean; mode: string }> => {
      const mode = oauthMode
      sessionStorage.removeItem('typo_oauth_mode')

      if (mode === 'link') {
        const linkRes = await authApiClient.linkGoogle({ code })
        // Confirm Google provider association was successfully persisted
        if (!linkRes || !linkRes.account) {
          throw new Error('Failed to verify Google account link association.')
        }
      } else {
        await handleGoogleAuth({ code, state: state || undefined })
      }
      return { success: true, mode }
    }

    const processAuth = async () => {
      try {
        let exchangePromise = inFlightClientExchanges.get(code)
        if (!exchangePromise) {
          exchangePromise = doExchange()
          inFlightClientExchanges.set(code, exchangePromise)
        }

        const res = await exchangePromise

        // Late response guard: do not overwrite timeout error or prior navigation
        if (isTimedOutRef.current || hasNavigatedRef.current) return

        setStatus('success')
        const destination = res.mode === 'link' ? '/settings' : '/dashboard'
        setTimeout(() => safeNavigate(destination), 400)
      } catch (err: unknown) {
        // Late response guard
        if (isTimedOutRef.current || hasNavigatedRef.current) return

        setStatus('error')
        const rawMessage = err instanceof Error ? err.message : 'Google authentication failed.'

        if (
          rawMessage.toLowerCase().includes('already exists') ||
          rawMessage.toLowerCase().includes('log in with your password')
        ) {
          setErrorTitle('Link Your Existing Account')
          setErrorMessage(
            'An account with this email address already exists. Please log in with your password first to link your Google account.',
          )
          setRequiresLink(true)
        } else if (rawMessage.toLowerCase().includes('invalid_grant') || rawMessage.toLowerCase().includes('expired')) {
          setErrorTitle('Authorization Code Expired')
          setErrorMessage('The Google authorization request expired or was already completed. Please try signing in again.')
        } else if (rawMessage.toLowerCase().includes('already been redeemed') || rawMessage.toLowerCase().includes('replay')) {
          setErrorTitle('Authorization Code Already Used')
          setErrorMessage('This Google authorization code has already been processed. Please initiate a new sign-in.')
        } else if (rawMessage.toLowerCase().includes('too many') || rawMessage.toLowerCase().includes('rate limit')) {
          setErrorTitle('Authentication Paused')
          setErrorMessage(rawMessage)
        } else if (rawMessage.toLowerCase().includes('state')) {
          setErrorTitle('Security Check Failed')
          setErrorMessage('OAuth state verification failed. Please try signing in again from TYPO.')
        } else {
          setErrorTitle(oauthMode === 'link' ? 'Account Linking Failed' : 'Authentication Failed')
          setErrorMessage(rawMessage)
        }
      } finally {
        inFlightClientExchanges.delete(code)
      }
    }

    processAuth()
  }, [code, oauthError, state, handleGoogleAuth, oauthMode, safeNavigate])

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
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-full ${
                requiresLink ? 'bg-amber-500/20 text-amber-400' : 'bg-rose-500/20 text-rose-400'
              }`}
            >
              {requiresLink ? (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                  />
                </svg>
              ) : (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="font-display text-xl font-bold text-white">{errorTitle}</h2>
              <p className="font-body text-xs text-muted leading-relaxed">{errorMessage}</p>
            </div>

            <div className="mt-4 flex flex-col gap-2 w-full">
              {requiresLink ? (
                <Link
                  to="/login"
                  className="w-full rounded-xl bg-lime py-3 font-display text-xs font-bold uppercase tracking-wider text-midnight transition-transform hover:scale-[1.02]"
                >
                  Log In With Password to Link
                </Link>
              ) : oauthMode === 'link' ? (
                <Link
                  to="/settings"
                  className="w-full rounded-xl bg-surfaceElevated border border-subtle py-3 font-display text-xs font-bold uppercase tracking-wider text-white hover:border-lime/50"
                >
                  Return to Settings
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
