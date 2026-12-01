import crypto from 'crypto'
import type { Response } from 'express'
import { db, type SessionRecord, type UserRecord } from '../../../db/databaseStore.js'

export const SESSION_COOKIE_NAME = 'wordpace_session'
export const TYPO_SESSION_COOKIE_NAME = 'typo_session'
export const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000 // 14 days

export const sessionService = {
  SESSION_COOKIE_NAME,
  TYPO_SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  /**
   * Hashes an opaque token using SHA-256 for secure database storage.
   */
  hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex')
  },

  /**
   * Generates a cryptographically secure 256-bit random session token.
   */
  generateOpaqueToken(): string {
    return crypto.randomBytes(32).toString('hex')
  },

  /**
   * Creates a session and persists its hash to the database.
   */
  async createSession(userId: string): Promise<{ token: string; session: SessionRecord }> {
    const token = this.generateOpaqueToken()
    const tokenHash = this.hashToken(token)
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS)

    const session = await db.createSession(userId, tokenHash, expiresAt)
    return { token, session }
  },

  /**
   * Sets the HttpOnly session cookie on the Express response.
   * Sets wordpace_session for backward compatibility and typo_session for rebranding.
   */
  setSessionCookie(res: Response, token: string): void {
    const isCookieSecure =
      process.env.COOKIE_SECURE === 'true'
        ? true
        : process.env.COOKIE_SECURE === 'false'
          ? false
          : process.env.NODE_ENV === 'production'
    const cookieOptions = {
      httpOnly: true,
      secure: isCookieSecure,
      sameSite: 'lax' as const,
      path: '/',
      maxAge: SESSION_TTL_MS,
    }
    res.cookie(SESSION_COOKIE_NAME, token, cookieOptions)
    res.cookie(TYPO_SESSION_COOKIE_NAME, token, cookieOptions)
  },

  /**
   * Clears the session cookie.
   */
  clearSessionCookie(res: Response): void {
    const clearOptions = {
      httpOnly: true,
      sameSite: 'lax' as const,
      path: '/',
    }
    res.clearCookie(SESSION_COOKIE_NAME, clearOptions)
    res.clearCookie(TYPO_SESSION_COOKIE_NAME, clearOptions)
  },

  /**
   * Validates an opaque token and returns the session & user if valid.
   */
  async validateSessionToken(token: string): Promise<(SessionRecord & { user: UserRecord }) | null> {
    if (!token || typeof token !== 'string') return null
    const tokenHash = this.hashToken(token)
    return db.findSessionByTokenHash(tokenHash)
  },

  /**
   * Revokes a session by ID.
   */
  async revokeSession(sessionId: string, userId: string): Promise<boolean> {
    return db.revokeSession(sessionId, userId)
  },

  /**
   * Revokes a session by its raw token.
   */
  async revokeSessionByToken(token: string): Promise<boolean> {
    if (!token || typeof token !== 'string') return false
    const sessionWithUser = await this.validateSessionToken(token)
    if (!sessionWithUser) return false
    return db.revokeSession(sessionWithUser.id, sessionWithUser.userId)
  },

  /**
   * Rotates an active session token, revoking the old one and issuing a fresh token.
   */
  async rotateSessionToken(oldToken: string, res?: Response): Promise<{ token: string; session: SessionRecord } | null> {
    const sessionWithUser = await this.validateSessionToken(oldToken)
    if (!sessionWithUser) return null

    // Revoke old session
    await db.revokeSession(sessionWithUser.id, sessionWithUser.userId)

    // Create fresh session
    const fresh = await this.createSession(sessionWithUser.userId)
    if (res) {
      this.setSessionCookie(res, fresh.token)
    }
    return fresh
  },

  /**
   * Revokes all sessions for a user, optionally preserving the current one.
   */
  async revokeAllUserSessions(userId: string, preserveSessionId?: string): Promise<number> {
    return db.revokeAllUserSessionsExcept(userId, preserveSessionId)
  },

  /**
   * Lists active sessions for a user.
   */
  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    return db.listUserSessions(userId)
  },
}
