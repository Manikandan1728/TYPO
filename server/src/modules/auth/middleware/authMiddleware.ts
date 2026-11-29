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

    // 1. Check HttpOnly cookie (supporting both typo_session and legacy wordpace_session)
    if (req.cookies && (req.cookies[TYPO_SESSION_COOKIE_NAME] || req.cookies[SESSION_COOKIE_NAME])) {
      token = req.cookies[TYPO_SESSION_COOKIE_NAME] || req.cookies[SESSION_COOKIE_NAME]
    }

    // 2. Fallback to Authorization: Bearer <token>
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1]
    }

    if (!token) {
      res.status(401).json({
        error: 'Authentication required. Please log in to continue.',
        code: 'UNAUTHORIZED',
      })
      return
    }

    const validated = await sessionService.validateSessionToken(token)

    if (!validated) {
      // Clear invalid cookie
      sessionService.clearSessionCookie(res)
      res.status(401).json({
        error: 'Session expired or invalid. Please log in again.',
        code: 'SESSION_INVALID',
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
    let token: string | undefined
    if (req.cookies && (req.cookies[TYPO_SESSION_COOKIE_NAME] || req.cookies[SESSION_COOKIE_NAME])) {
      token = req.cookies[TYPO_SESSION_COOKIE_NAME] || req.cookies[SESSION_COOKIE_NAME]
    } else if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1]
    }

    if (token) {
      const validated = await sessionService.validateSessionToken(token)
      if (validated) {
        req.user = validated.user
        req.session = validated
      }
    }
    next()
  } catch {
    next()
  }
}
