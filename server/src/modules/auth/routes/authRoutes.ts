import { Router, type Request, type Response } from 'express'
import { db } from '../../../db/databaseStore.js'
import { passwordService } from '../services/passwordService.js'
import { sessionService } from '../services/sessionService.js'
import { emailProvider } from '../providers/emailProvider.js'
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

    if (!user) {
      // Generic error message to prevent account enumeration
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

    const isValid = await passwordService.verifyPassword(currentPassword, user.passwordHash)
    if (!isValid) {
      res.status(401).json({ error: 'Current password is incorrect.' })
      return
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
