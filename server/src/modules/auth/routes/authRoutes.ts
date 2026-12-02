import { Router, type Request, type Response } from 'express'
import crypto from 'node:crypto'
import { db, type UserRecord } from '../../../db/databaseStore.js'
import { config } from '../../../config/env.js'
import { passwordService } from '../services/passwordService.js'
import { sessionService } from '../services/sessionService.js'
import { emailProvider } from '../providers/emailProvider.js'
import { googleAuthService } from '../services/googleAuthService.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { connectionManager } from '../../multiplayer/services/connectionManager.js'
import {
  authLimiter,
  loginRateLimiter,
  registerRateLimiter,
  passwordChangeRateLimiter,
  oauthInitiateRateLimiter,
  oauthCallbackRateLimiter,
  oauthLinkRateLimiter,
} from '../middleware/authRateLimiters.js'
import {
  registerSchema,
  loginSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../schemas/auth.schema.js'

export const authRouter = Router()

function isInternalDatabaseError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const err = error as { name?: string; code?: string; clientVersion?: string; message?: string }
  if (typeof err.clientVersion === 'string') return true
  if (typeof err.name === 'string' && err.name.startsWith('Prisma')) return true
  if (
    typeof err.code === 'string' &&
    /^(P\d{4}|ECONN|ETIMEDOUT|ENOTFOUND|57P\d+|42P\d+|22P\d+|23\d{3})$/.test(err.code)
  ) {
    return true
  }
  const msg = typeof err.message === 'string' ? err.message : ''
  return (
    /prisma\./i.test(msg) ||
    /does not exist in the current database/i.test(msg) ||
    /invalid .* invocation/i.test(msg) ||
    /\b(?:postgresql|postgres|sql|econnrefused)\b/i.test(msg)
  )
}

function getSafeAuthErrorResponse(
  error: unknown,
  fallbackMessage: string,
): { status: number; message: string; requiresLink?: boolean; email?: string } {
  const err = (error ?? {}) as {
    statusCode?: number
    message?: string
    requiresLink?: boolean
    email?: string
  }

  if (isInternalDatabaseError(error)) {
    return {
      status: 503,
      message: 'Authentication service is temporarily unavailable. Please try again shortly.',
    }
  }

  const status = typeof err.statusCode === 'number' ? err.statusCode : 400
  const message = typeof err.message === 'string' && err.message.trim().length > 0 ? err.message : fallbackMessage

  return {
    status,
    message,
    requiresLink: Boolean(err.requiresLink),
    email: err.email,
  }
}

// In-memory token storage for password resets (tokenHash -> { userId, expiresAt })
const resetTokens = new Map<string, { userId: string; expiresAt: Date }>()
// In-memory state storage for OAuth CSRF protection (state -> expiresAt)
const oauthStates = new Map<string, { expiresAt: Date }>()

function cleanupExpiredStates() {
  const now = new Date()
  for (const [s, data] of oauthStates.entries()) {
    if (data.expiresAt < now) {
      oauthStates.delete(s)
    }
  }
}

// Track redeemed authorization codes to prevent replay attacks (code -> redeemedAt timestamp)
const redeemedCodes = new Map<string, number>()

function cleanupExpiredRedeemedCodes() {
  const cutoff = Date.now() - 10 * 60 * 1000 // 10 minutes
  for (const [codeKey, timestamp] of redeemedCodes.entries()) {
    if (timestamp < cutoff) {
      redeemedCodes.delete(codeKey)
    }
  }
}

interface InFlightAuthResult {
  user: {
    id: string
    email: string
    accountStatus: string
    createdAt: Date
  }
  profile: any
  preferences: any
}

interface InFlightExchange {
  promise: Promise<InFlightAuthResult>
  state: string | undefined
}

// In-flight deduplication cache to handle concurrent requests (e.g. React StrictMode mounts)
const inFlightCodeExchanges = new Map<string, InFlightExchange>()

async function generateUniqueUsername(base: string): Promise<string> {
  const cleaned = base.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 15) || 'user'
  let candidate = cleaned.length >= 3 ? cleaned : `user_${cleaned}`
  let exists = await db.findUserByUsername(candidate)
  let attempts = 0
  while (exists && attempts < 20) {
    const suffix = Math.floor(1000 + Math.random() * 9000)
    candidate = `${cleaned.slice(0, 10)}_${suffix}`
    exists = await db.findUserByUsername(candidate)
    attempts++
  }
  if (exists) {
    candidate = `user_${Date.now().toString(36)}`
  }
  return candidate
}

// POST /api/v1/auth/register
authRouter.post('/register', registerRateLimiter, async (req: Request, res: Response) => {
  try {
    const parsed = registerSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      })
      return
    }

    const { email, username, displayName, password } = parsed.data

    // Check existing email
    const existingEmail = await db.findUserByEmail(email)
    if (existingEmail) {
      res.status(409).json({ error: 'A user with this email address already exists.' })
      return
    }

    // Check existing username
    const existingUsername = await db.findUserByUsername(username)
    if (existingUsername) {
      res.status(409).json({ error: 'This username is already taken.' })
      return
    }

    // Hash password with Argon2id
    const passwordHash = await passwordService.hashPassword(password)

    // Create user and profile
    const { user, profile } = await db.createUser({
      email,
      passwordHash,
      username,
      displayName,
    })

    const preferences = await db.getPreferences(user.id)

    // Create session and set cookie
    const { token } = await sessionService.createSession(user.id)
    sessionService.setSessionCookie(res, token)

    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
      },
      profile,
      preferences,
    })
  } catch (error) {
    console.error('Registration error:', error)
    res.status(500).json({ error: 'Failed to create user account.' })
  }
})

// POST /api/v1/auth/login
authRouter.post('/login', loginRateLimiter, async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      })
      return
    }

    const { login, password } = parsed.data
    const normalized = login.trim().toLowerCase()

    // Find by email or username
    let user = await db.findUserByEmail(normalized)
    if (!user) {
      const match = await db.findUserByUsername(normalized)
      if (match) user = match.user
    }

    if (!user || !user.passwordHash) {
      // Generic error message to prevent account enumeration, or if user signed up with Google only
      res.status(401).json({ error: 'Invalid credentials. Please check your username/email and password.' })
      return
    }

    // Verify password with Argon2id
    const isValid = await passwordService.verifyPassword(password, user.passwordHash)
    if (!isValid) {
      res.status(401).json({ error: 'Invalid credentials. Please check your username/email and password.' })
      return
    }

    // Create session and set cookie
    const { token } = await sessionService.createSession(user.id)
    sessionService.setSessionCookie(res, token)

    const profile = await db.findProfileByUserId(user.id)
    const preferences = await db.getPreferences(user.id)

    res.json({
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
      },
      profile,
      preferences,
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ error: 'An error occurred during login.' })
  }
})

// POST /api/v1/auth/logout
authRouter.post('/logout', async (req: Request, res: Response) => {
  try {
    const token =
      req.cookies?.[sessionService.TYPO_SESSION_COOKIE_NAME] ||
      req.cookies?.[sessionService.SESSION_COOKIE_NAME] ||
      req.headers.authorization?.split(' ')[1]
    if (token) {
      const sessionWithUser = await sessionService.validateSessionToken(token)
      if (sessionWithUser) {
        connectionManager.disconnectSession(sessionWithUser.id, 'LOGOUT', 'User logged out.')
      }
      await sessionService.revokeSessionByToken(token)
    }
    sessionService.clearSessionCookie(res)
    res.json({ message: 'Successfully logged out.' })
  } catch (error) {
    console.error('Logout error:', error)
    res.status(500).json({ error: 'Failed to log out.' })
  }
})

// GET /api/v1/auth/me
authRouter.get('/me', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.user!
    const profile = await db.findProfileByUserId(user.id)
    const preferences = await db.getPreferences(user.id)

    res.json({
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
      },
      profile,
      preferences,
    })
  } catch (error) {
    console.error('Get me error:', error)
    res.status(500).json({ error: 'Failed to retrieve user profile.' })
  }
})

// POST /api/v1/auth/change-password
authRouter.post('/change-password', requireAuth, passwordChangeRateLimiter, async (req: Request, res: Response) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      })
      return
    }

    const { currentPassword, newPassword } = parsed.data
    const user = req.user!

    if (user.passwordHash) {
      if (!currentPassword) {
        res.status(400).json({ error: 'Current password is required.' })
        return
      }
      const isValid = await passwordService.verifyPassword(currentPassword, user.passwordHash)
      if (!isValid) {
        res.status(401).json({ error: 'Current password is incorrect.' })
        return
      }
    }

    const newHash = await passwordService.hashPassword(newPassword)
    await db.updateUserPassword(user.id, newHash)

    // Revoke all other active sessions for security
    await sessionService.revokeAllUserSessions(user.id, req.session?.id)
    // Disconnect any other sockets belonging to user except current session
    const currentSessionId = req.session?.id
    const userSockets = connectionManager.getUserSocketIds(user.id)
    for (const sId of userSockets) {
      const ctx = connectionManager.getContext(sId)
      if (ctx && ctx.sessionId !== currentSessionId) {
        connectionManager.disconnectSession(ctx.sessionId, 'ALL_SESSIONS_REVOKED', 'Password changed. Other sessions revoked.')
      }
    }

    res.json({ message: 'Password updated successfully. Other active sessions were revoked.' })
  } catch (error) {
    console.error('Change password error:', error)
    res.status(500).json({ error: 'Failed to change password.' })
  }
})

// POST /api/v1/auth/forgot-password
authRouter.post('/forgot-password', authLimiter, async (req: Request, res: Response) => {
  try {
    if (config.NODE_ENV === 'production') {
      res.status(503).json({
        error: 'Password reset via email is not configured on this server.',
        code: 'EMAIL_NOT_CONFIGURED',
      })
      return
    }

    const parsed = forgotPasswordSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid email format' })
      return
    }

    const { email } = parsed.data
    const user = await db.findUserByEmail(email)

    if (user) {
      const resetToken = sessionService.generateOpaqueToken()
      const tokenHash = sessionService.hashToken(resetToken)
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

      await emailProvider.sendPasswordResetEmail(user.email, resetToken)
      resetTokens.set(tokenHash, { userId: user.id, expiresAt })
    }

    // Generic response to prevent email enumeration
    res.json({
      message: 'If an account with that email exists, password reset instructions have been sent.',
    })
  } catch (error) {
    console.error('Forgot password error:', error)
    res.status(500).json({ error: 'Failed to process password reset request.' })
  }
})

// POST /api/v1/auth/reset-password
authRouter.post('/reset-password', async (req: Request, res: Response) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      })
      return
    }

    const { token, newPassword } = parsed.data
    const tokenHash = sessionService.hashToken(token)
    const record = resetTokens.get(tokenHash)

    if (!record || record.expiresAt < new Date()) {
      res.status(400).json({ error: 'Invalid or expired password reset token.' })
      return
    }

    // Invalidate token immediately
    resetTokens.delete(tokenHash)

    // Hash and update password
    const newHash = await passwordService.hashPassword(newPassword)
    await db.updateUserPassword(record.userId, newHash)

    // Revoke all active sessions
    await sessionService.revokeAllUserSessions(record.userId)
    connectionManager.disconnectUser(record.userId, 'ALL_SESSIONS_REVOKED', 'Password reset. All sessions revoked.')

    res.json({ message: 'Password has been reset successfully. Please log in with your new password.' })
  } catch (error) {
    console.error('Reset password error:', error)
    res.status(500).json({ error: 'Failed to reset password.' })
  }
})

// GET /api/v1/auth/sessions
authRouter.get('/sessions', requireAuth, async (req: Request, res: Response) => {
  try {
    const sessions = await sessionService.listUserSessions(req.user!.id)
    const formatted = sessions.map((s) => ({
      id: s.id,
      createdAt: s.createdAt,
      lastUsedAt: s.lastUsedAt,
      isCurrent: s.id === req.session?.id,
    }))
    res.json({ sessions: formatted })
  } catch (error) {
    console.error('List sessions error:', error)
    res.status(500).json({ error: 'Failed to list active sessions.' })
  }
})

// DELETE /api/v1/auth/sessions/:id
authRouter.delete('/sessions/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const success = await sessionService.revokeSession(id, req.user!.id)
    if (!success) {
      res.status(404).json({ error: 'Session not found or already revoked.' })
      return
    }

    // If revoked current session, clear cookie
    if (id === req.session?.id) {
      sessionService.clearSessionCookie(res)
    }

    connectionManager.disconnectSession(id, 'SESSION_REVOKED', 'Session was revoked.')

    res.json({ message: 'Session revoked successfully.' })
  } catch (error) {
    console.error('Revoke session error:', error)
    res.status(500).json({ error: 'Failed to revoke session.' })
  }
})

// DELETE /api/v1/auth/account
authRouter.delete('/account', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id
    connectionManager.disconnectUser(userId, 'ACCOUNT_DELETED', 'Account has been deleted.')
    await db.deleteUser(userId)
    sessionService.clearSessionCookie(res)
    res.json({ message: 'Account and associated records have been permanently deleted.' })
  } catch (error) {
    console.error('Delete account error:', error)
    res.status(500).json({ error: 'Failed to delete account.' })
  }
})

// ── Google OAuth & Authentication Methods ────────────────────────────────────

async function completeGoogleAuth(googleUser: any): Promise<InFlightAuthResult> {
  let oauthAccount = await db.findOAuthAccount('google', googleUser.sub)
  let user: UserRecord | null = null

  if (oauthAccount) {
    user = await db.findUserById(oauthAccount.userId)
    if (!user || user.accountStatus === 'DELETED') {
      const err = new Error('Account has been deleted or deactivated.')
      ;(err as any).statusCode = 403
      throw err
    }
  } else {
    const existingUser = await db.findUserByEmail(googleUser.email)
    if (existingUser) {
      const err = new Error(
        'An account with this email address already exists. Please log in with your password first to link your Google account.',
      )
      ;(err as any).statusCode = 409
      ;(err as any).requiresLink = true
      ;(err as any).email = googleUser.email
      throw err
    }

    const username = await generateUniqueUsername(googleUser.name || googleUser.email.split('@')[0])
    const displayName = googleUser.name || username

    const created = await db.createUser({
      email: googleUser.email,
      passwordHash: null,
      username,
      displayName,
      emailVerifiedAt: googleUser.emailVerified ? new Date() : null,
    })
    user = created.user

    oauthAccount = await db.createOAuthAccount({
      userId: user.id,
      provider: 'google',
      providerUserId: googleUser.sub,
      email: googleUser.email,
      avatarUrl: googleUser.picture ?? null,
    })
  }

  const profile = await db.findProfileByUserId(user.id)
  const preferences = await db.getPreferences(user.id)

  return {
    user: {
      id: user.id,
      email: user.email,
      accountStatus: user.accountStatus,
      createdAt: user.createdAt,
    },
    profile,
    preferences,
  }
}

// GET /api/v1/auth/google/url
authRouter.get('/google/url', oauthInitiateRateLimiter, (req: Request, res: Response) => {
  try {
    if (!googleAuthService.isConfigured()) {
      res.status(503).json({
        error: 'Google authentication is not configured on this server.',
        configured: false,
      })
      return
    }

    cleanupExpiredStates()
    const state = crypto.randomBytes(32).toString('hex')
    oauthStates.set(state, { expiresAt: new Date(Date.now() + 10 * 60 * 1000) })

    const isCookieSecure =
      process.env.COOKIE_SECURE === 'true'
        ? true
        : process.env.COOKIE_SECURE === 'false'
          ? false
          : process.env.NODE_ENV === 'production'

    res.cookie('typo_oauth_state', state, {
      httpOnly: true,
      secure: isCookieSecure,
      sameSite: 'lax',
      path: '/api/v1/auth',
      maxAge: 10 * 60 * 1000,
    })

    const redirectUriParam = typeof req.query.redirectUri === 'string' ? req.query.redirectUri : undefined
    const authUrl = googleAuthService.generateAuthUrl(state, redirectUriParam)
    res.json({ url: authUrl, state, configured: true })
  } catch (error) {
    console.error('Google auth url error:', error)
    res.status(500).json({ error: 'Failed to generate Google authorization URL.' })
  }
})

// POST /api/v1/auth/google/callback
authRouter.post('/google/callback', oauthCallbackRateLimiter, async (req: Request, res: Response) => {
  try {
    const { code, idToken, state, redirectUri } = req.body

    if (!code && !idToken) {
      res.status(400).json({ error: 'Either code or idToken is required for Google authentication.' })
      return
    }

    const effectiveRedirect = typeof redirectUri === 'string' ? redirectUri : undefined

    // Check concurrent in-flight code exchange BEFORE consuming oauthStates so StrictMode double-mounts succeed
    if (code) {
      cleanupExpiredRedeemedCodes()

      // Anti-Replay: Prevent reusing already redeemed authorization codes
      if (redeemedCodes.has(code)) {
        res.status(400).json({
          error: 'This authorization code has already been redeemed and cannot be replayed.',
        })
        return
      }

      if (inFlightCodeExchanges.has(code)) {
        const inFlight = inFlightCodeExchanges.get(code)!
        if (state && inFlight.state && state !== inFlight.state) {
          res.status(400).json({ error: 'OAuth state mismatch on concurrent request.' })
          return
        }

        try {
          const authResult = await inFlight.promise
          // Note: Each request creates its own distinct authenticated session for the verified user
          const { token } = await sessionService.createSession(authResult.user.id)
          sessionService.setSessionCookie(res, token)
          res.json({
            user: authResult.user,
            profile: authResult.profile,
            preferences: authResult.preferences,
          })
          return
        } catch (err: unknown) {
          const safe = getSafeAuthErrorResponse(err, 'Google authentication failed.')
          res.status(safe.status).json({
            error: safe.message,
            requiresLink: Boolean(safe.requiresLink),
            email: safe.email,
          })
          return
        }
      }
    }

    // CSRF / OAuth state validation (mandatory in production for authorization code flow)
    if (config.NODE_ENV === 'production' && code && !state) {
      res.status(400).json({ error: 'OAuth state parameter is required.' })
      return
    }

    if (state !== undefined) {
      cleanupExpiredStates()
      const stored = oauthStates.get(state)
      if (!stored || stored.expiresAt < new Date()) {
        res.status(400).json({ error: 'Invalid or expired OAuth state. Please try again.' })
        return
      }
      oauthStates.delete(state)

      const cookieState = req.cookies?.typo_oauth_state
      if ((config.NODE_ENV === 'production' && !cookieState) || (cookieState && cookieState !== state)) {
        res.status(400).json({ error: 'OAuth state does not match the initiating browser session.' })
        return
      }
      res.clearCookie('typo_oauth_state', { path: '/api/v1/auth' })
    }

    const executeAuth = async (): Promise<InFlightAuthResult> => {
      const googleUser = idToken
        ? await googleAuthService.verifyIdToken(idToken)
        : await googleAuthService.exchangeCodeForUser(code, effectiveRedirect)

      if (!googleUser || !googleUser.email || !googleUser.sub) {
        throw new Error('Failed to retrieve verified user information from Google.')
      }

      return completeGoogleAuth(googleUser)
    }

    const authPromise = executeAuth()
    if (code) {
      inFlightCodeExchanges.set(code, { promise: authPromise, state })
    }

    let authResult: InFlightAuthResult
    try {
      authResult = await authPromise
      if (code) {
        redeemedCodes.set(code, Date.now())
      }
    } finally {
      if (code) {
        inFlightCodeExchanges.delete(code)
      }
    }

    const { token } = await sessionService.createSession(authResult.user.id)
    sessionService.setSessionCookie(res, token)
    res.json({
      user: authResult.user,
      profile: authResult.profile,
      preferences: authResult.preferences,
    })
  } catch (error: unknown) {
    console.error('Google auth callback error:', error instanceof Error ? error.message : 'Unknown error')
    const safe = getSafeAuthErrorResponse(error, 'Google authentication failed.')
    res.status(safe.status).json({
      error: safe.message,
      requiresLink: Boolean(safe.requiresLink),
      email: safe.email,
    })
  }
})

// POST /api/v1/auth/google/link
authRouter.post('/google/link', requireAuth, oauthLinkRateLimiter, async (req: Request, res: Response) => {
  try {
    const { code, idToken, redirectUri } = req.body
    if (!code && !idToken) {
      res.status(400).json({ error: 'Either code or idToken is required to link Google account.' })
      return
    }

    if (code) {
      cleanupExpiredRedeemedCodes()
      if (redeemedCodes.has(code)) {
        res.status(400).json({ error: 'This authorization code has already been redeemed and cannot be replayed.' })
        return
      }
    }

    const effectiveRedirect = typeof redirectUri === 'string' ? redirectUri : undefined
    const googleUser = idToken
      ? await googleAuthService.verifyIdToken(idToken)
      : await googleAuthService.exchangeCodeForUser(code, effectiveRedirect)

    if (code) {
      redeemedCodes.set(code, Date.now())
    }

    const existingOAuth = await db.findOAuthAccount('google', googleUser.sub)
    if (existingOAuth) {
      if (existingOAuth.userId === req.user!.id) {
        res.json({ message: 'Google account is already linked to your profile.', account: existingOAuth })
        return
      }
      res.status(409).json({ error: 'This Google account is already linked to another user.' })
      return
    }

    const linked = await db.createOAuthAccount({
      userId: req.user!.id,
      provider: 'google',
      providerUserId: googleUser.sub,
      email: googleUser.email,
      avatarUrl: googleUser.picture ?? null,
    })

    res.json({ message: 'Google account successfully linked.', account: linked })
  } catch (error: unknown) {
    console.error('Google link error:', error instanceof Error ? error.message : 'Unknown error')
    const safe = getSafeAuthErrorResponse(error, 'Failed to link Google account.')
    res.status(safe.status).json({ error: safe.message })
  }
})

// POST /api/v1/auth/google/unlink
authRouter.post('/google/unlink', requireAuth, oauthLinkRateLimiter, async (req: Request, res: Response) => {
  try {
    const success = await db.unlinkOAuthAccount(req.user!.id, 'google')
    if (!success) {
      res.status(404).json({ error: 'Google account is not linked.' })
      return
    }
    res.json({ message: 'Google account unlinked successfully.' })
  } catch (error: unknown) {
    console.error('Google unlink error:', error)
    const safe = getSafeAuthErrorResponse(error, 'Failed to unlink Google account.')
    res.status(safe.status).json({ error: safe.message })
  }
})

// GET /api/v1/auth/methods
authRouter.get('/methods', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.user!
    const oauthAccounts = await db.findOAuthAccountsByUserId(user.id)
    const hasPassword = Boolean(user.passwordHash && user.passwordHash.length > 0)

    res.json({
      hasPassword,
      providers: oauthAccounts.map((a) => ({
        id: a.id,
        provider: a.provider,
        email: a.email,
        createdAt: a.createdAt,
      })),
      canUnlink: hasPassword || oauthAccounts.length > 1,
    })
  } catch (error) {
    console.error('Auth methods error:', error)
    res.status(500).json({ error: 'Failed to retrieve authentication methods.' })
  }
})
