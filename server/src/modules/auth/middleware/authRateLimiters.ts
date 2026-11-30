/**
 * server/src/modules/auth/middleware/authRateLimiters.ts
 * Fine-grained, scoped rate limiting for authentication endpoints.
 * Protects credential endpoints against brute-force attacks while preventing
 * session checks (GET /auth/me) and OAuth flows from blocking legitimate users.
 */

import rateLimit, { type RateLimitRequestHandler, type Options } from 'express-rate-limit'
import type { Request, Response } from 'express'

const isTest = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true'
const isDev = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV

/**
 * Helper to build custom 429 response with exact Retry-After information.
 */
function createRateLimitHandler(actionName: string): Options['handler'] {
  return (_req: Request, res: Response) => {
    const retryHeader = res.getHeader('Retry-After')
    const retryAfterSeconds = retryHeader ? Number(retryHeader) : 60
    const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60))
    res.status(429).json({
      error: `Too many ${actionName} attempts. Please wait ${minutes} minute${minutes > 1 ? 's' : ''} before trying again.`,
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      retryAfterSeconds,
    })
  }
}

/**
 * 1. Password Login Limiter
 * Applied strictly to POST /api/v1/auth/login.
 * 10 attempts per 15 minutes in production; 200 in development; 10000 in tests.
 */
export const loginRateLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 10000 : isDev ? 200 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createRateLimitHandler('login'),
})

/**
 * 2. User Registration Limiter
 * Applied strictly to POST /api/v1/auth/register.
 * 15 accounts per hour in production; 100 in development.
 */
export const registerRateLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isTest ? 10000 : isDev ? 200 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createRateLimitHandler('registration'),
})

/**
 * 3. Password Change Limiter
 * Applied to POST /api/v1/auth/password/change.
 */
export const passwordChangeRateLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 10000 : isDev ? 100 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createRateLimitHandler('password update'),
})

/**
 * 4. Google OAuth Initiation Limiter
 * Applied to GET /api/v1/auth/google/url.
 * Allows generous quota (120 per 15 min in prod, 500 in dev) to accommodate page reloads.
 */
export const oauthInitiateRateLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 10000 : isDev ? 500 : 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createRateLimitHandler('OAuth initiation'),
})

/**
 * 5. Google OAuth Callback Limiter
 * Applied to POST /api/v1/auth/google/callback.
 */
export const oauthCallbackRateLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 10000 : isDev ? 500 : 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createRateLimitHandler('OAuth callback'),
})

/**
 * 6. Google Account Link / Unlink Limiter
 * Applied to POST /api/v1/auth/google/link and POST /api/v1/auth/google/unlink.
 */
export const oauthLinkRateLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 10000 : isDev ? 200 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createRateLimitHandler('account linking'),
})

/**
 * Legacy export for backward compatibility with existing tests.
 */
export const authLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 10000 : isDev ? 1000 : 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createRateLimitHandler('authentication'),
})
