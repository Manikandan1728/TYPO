import type { Request, Response, NextFunction } from 'express'
import { sessionService, SESSION_COOKIE_NAME, TYPO_SESSION_COOKIE_NAME } from '../services/sessionService.js'
import type { UserRecord, SessionRecord } from '../../../db/databaseStore.js'

// Extend Express Request interface with authenticated context
declare global {
  namespace Express {
    interface Request {
      user?: UserRecord
      session?: SessionRecord
    }
  }
}

/**
 * Authentication Middleware.
 * Extracts session token from HttpOnly cookie (or Authorization Bearer header for API clients),
 * verifies cryptographic token hash, checks expiration and status, and attaches user & session.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    let token: string | undefined

    // 1. Check HttpOnly cookie with deterministic precedence and validation:
    // Prefer TYPO_SESSION_COOKIE_NAME. If present and valid, use it.
    // If not present or invalid, check legacy SESSION_COOKIE_NAME ('wordpace_session').
    // If legacy is valid and typo cookie was absent, transparently forward-migrate by setting typo_session cookie.
    let validated: (SessionRecord & { user: UserRecord }) | null = null

    if (req.cookies && req.cookies[TYPO_SESSION_COOKIE_NAME]) {
      const candidateToken = req.cookies[TYPO_SESSION_COOKIE_NAME]
      const result = await sessionService.validateSessionToken(candidateToken)
      if (result) {
        token = candidateToken
        validated = result
      }
    }

    if (!validated && req.cookies && req.cookies[SESSION_COOKIE_NAME]) {
      const legacyToken = req.cookies[SESSION_COOKIE_NAME]
      const result = await sessionService.validateSessionToken(legacyToken)
      if (result) {
        token = legacyToken
        validated = result
        // Transparent forward-migration: establish modern typo_session cookie
        sessionService.setSessionCookie(res, legacyToken)
      }
    }

    // 2. Fallback to Authorization: Bearer <token>
    if (!validated && req.headers.authorization?.startsWith('Bearer ')) {
      const bearerToken = req.headers.authorization.split(' ')[1]
      const result = await sessionService.validateSessionToken(bearerToken)
      if (result) {
        token = bearerToken
        validated = result
      }
    }

    if (!token || !validated) {
      if (req.cookies && (req.cookies[TYPO_SESSION_COOKIE_NAME] || req.cookies[SESSION_COOKIE_NAME])) {
        sessionService.clearSessionCookie(res)
        res.status(401).json({
          error: 'Session expired or invalid. Please log in again.',
          code: 'SESSION_INVALID',
        })
        return
      }

      res.status(401).json({
        error: 'Authentication required. Please log in to continue.',
        code: 'UNAUTHORIZED',
      })
      return
    }

    req.user = validated.user
    req.session = validated
    next()
  } catch (error) {
    console.error('requireAuth middleware error:', error)
    res.status(500).json({ error: 'Internal server error during authentication.' })
  }
}

/**
 * Optional Authentication Middleware.
 * Attaches user & session if valid, but does not reject unauthenticated guest requests.
 */
export async function optionalAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    let validated: (SessionRecord & { user: UserRecord }) | null = null

    if (req.cookies && req.cookies[TYPO_SESSION_COOKIE_NAME]) {
      const candidateToken = req.cookies[TYPO_SESSION_COOKIE_NAME]
      const result = await sessionService.validateSessionToken(candidateToken)
      if (result) {
        validated = result
      }
    }

    if (!validated && req.cookies && req.cookies[SESSION_COOKIE_NAME]) {
      const legacyToken = req.cookies[SESSION_COOKIE_NAME]
      const result = await sessionService.validateSessionToken(legacyToken)
      if (result) {
        validated = result
        sessionService.setSessionCookie(res, legacyToken)
      }
    }

    if (!validated && req.headers.authorization?.startsWith('Bearer ')) {
      const bearerToken = req.headers.authorization.split(' ')[1]
      const result = await sessionService.validateSessionToken(bearerToken)
      if (result) {
        validated = result
      }
    }

    if (validated) {
      req.user = validated.user
      req.session = validated
    }
    next()
  } catch {
    next()
  }
}
