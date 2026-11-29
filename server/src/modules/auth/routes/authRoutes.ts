import { Router, type Request, type Response } from 'express'
import crypto from 'node:crypto'
import { db, type UserRecord } from '../../../db/databaseStore.js'
import { passwordService } from '../services/passwordService.js'
import { sessionService } from '../services/sessionService.js'
import { emailProvider } from '../providers/emailProvider.js'
import { googleAuthService } from '../services/googleAuthService.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { connectionManager } from '../../multiplayer/services/connectionManager.js'
import {
  registerSchema,
  loginSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../schemas/auth.schema.js'

export const authRouter = Router()

// In-memory token storage for password resets (tokenHash -> { userId, expiresAt })
const resetTokens = new Map<string, { userId: string; expiresAt: Date }>()
// In-memory state storage for OAuth CSRF protection (state -> expiresAt)
const oauthStates = new Map<string, { expiresAt: Date }>()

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
authRouter.post('/register', async (req: Request, res: Response) => {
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
authRouter.post('/login', async (req: Request, res: Response) => {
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
    const token = req.cookies?.[sessionService.SESSION_COOKIE_NAME] || req.headers.authorization?.split(' ')[1]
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
authRouter.post('/change-password', requireAuth, async (req: Request, res: Response) => {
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
authRouter.post('/forgot-password', async (req: Request, res: Response) => {
  try {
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

      resetTokens.set(tokenHash, { userId: user.id, expiresAt })
      await emailProvider.sendPasswordResetEmail(user.email, resetToken)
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

// GET /api/v1/auth/google/url
authRouter.get('/google/url', (_req: Request, res: Response) => {
  try {
    if (!googleAuthService.isConfigured()) {
      res.status(503).json({
        error: 'Google authentication is not configured on this server.',
        configured: false,
      })
      return
    }

    const state = crypto.randomBytes(32).toString('hex')
    oauthStates.set(state, { expiresAt: new Date(Date.now() + 10 * 60 * 1000) })

    const authUrl = googleAuthService.generateAuthUrl(state)
    res.json({ url: authUrl, state, configured: true })
  } catch (error) {
    console.error('Google auth url error:', error)
    res.status(500).json({ error: 'Failed to generate Google authorization URL.' })
  }
})

// POST /api/v1/auth/google/callback
authRouter.post('/google/callback', async (req: Request, res: Response) => {
  try {
    const { code, idToken, state } = req.body

    if (!code && !idToken) {
      res.status(400).json({ error: 'Either code or idToken is required for Google authentication.' })
      return
    }

    if (state && oauthStates.has(state)) {
      const stored = oauthStates.get(state)!
      oauthStates.delete(state)
      if (stored.expiresAt < new Date()) {
        res.status(400).json({ error: 'OAuth state has expired. Please try again.' })
        return
      }
    }

    const googleUser = idToken
      ? await googleAuthService.verifyIdToken(idToken)
      : await googleAuthService.exchangeCodeForUser(code)

    if (!googleUser || !googleUser.email || !googleUser.sub) {
      res.status(400).json({ error: 'Failed to retrieve verified user information from Google.' })
      return
    }

    let oauthAccount = await db.findOAuthAccount('google', googleUser.sub)
    let user: UserRecord | null = null

    if (oauthAccount) {
      user = await db.findUserById(oauthAccount.userId)
      if (!user || user.accountStatus === 'DELETED') {
        res.status(403).json({ error: 'Account has been deleted or deactivated.' })
        return
      }
    } else {
      const existingUser = await db.findUserByEmail(googleUser.email)
      if (existingUser) {
        res.status(409).json({
          error: 'An account with this email address already exists. Please log in with your password first to link your Google account.',
          requiresLink: true,
          email: googleUser.email,
        })
        return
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

    const { token } = await sessionService.createSession(user.id)
    sessionService.setSessionCookie(res, token)

    const profile = await db.findProfileByUserId(user.id)
    const preferences = await db.getPreferences(user.id)

    res.json({
      user: {
        id: user.id,
        email: user.email,
        accountStatus: user.accountStatus,
        createdAt: user.createdAt,
      },
      profile,
      preferences,
    })
  } catch (error) {
    console.error('Google auth callback error:', error)
    const message = error instanceof Error ? error.message : 'Google authentication failed.'
    res.status(400).json({ error: message })
  }
})

// POST /api/v1/auth/google/link
authRouter.post('/google/link', requireAuth, async (req: Request, res: Response) => {
  try {
    const { code, idToken } = req.body
    if (!code && !idToken) {
      res.status(400).json({ error: 'Either code or idToken is required to link Google account.' })
      return
    }

    const googleUser = idToken
      ? await googleAuthService.verifyIdToken(idToken)
      : await googleAuthService.exchangeCodeForUser(code)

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
  } catch (error) {
    console.error('Google link error:', error)
    const message = error instanceof Error ? error.message : 'Failed to link Google account.'
    res.status(400).json({ error: message })
  }
})

// POST /api/v1/auth/google/unlink
authRouter.post('/google/unlink', requireAuth, async (req: Request, res: Response) => {
  try {
    const success = await db.unlinkOAuthAccount(req.user!.id, 'google')
    if (!success) {
      res.status(404).json({ error: 'Google account is not linked.' })
      return
    }
    res.json({ message: 'Google account unlinked successfully.' })
  } catch (error) {
    console.error('Google unlink error:', error)
    const message = error instanceof Error ? error.message : 'Failed to unlink Google account.'
    res.status(400).json({ error: message })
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
