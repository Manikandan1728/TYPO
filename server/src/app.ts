import express, { type Request, type Response, type NextFunction } from 'express'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import rateLimit from 'express-rate-limit'
import { config } from './config/env.js'
import { getDatabaseHealth } from './db/databaseStore.js'
import { logger } from './utils/logger.js'
import { metrics } from './utils/metrics.js'
import { evaluationService } from './modules/evaluation/services/evaluationService.js'
import { topicService } from './modules/topics/services/topicService.js'
import {
  evaluationRequestSchema,
  topicGenerateRequestSchema,
} from './modules/evaluation/schemas/evaluation.schema.js'
import { authRouter } from './modules/auth/routes/authRoutes.js'
import { profileRouter } from './modules/profiles/routes/profileRoutes.js'
import { writingRouter } from './modules/persistence/routes/writingRoutes.js'
import { typingRouter } from './modules/persistence/routes/typingRoutes.js'
import { migrationRouter } from './modules/persistence/routes/migrationRoutes.js'
import { socialRouter } from './modules/social/routes/socialRoutes.js'
import { multiplayerRouter } from './modules/multiplayer/routes/multiplayerRoutes.js'
import { garageRouter } from './modules/garage/garageRoutes.js'
import { analyticsRouter } from './modules/analytics/analyticsRoutes.js'
import { competitiveRouter } from './modules/competitive/competitiveRoutes.js'

export const app = express()

// 1. HTTP Security headers
app.use(helmet())

// 2. Strict CORS policy with credentials support
const allowedOrigins = [
  ...new Set([
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    config.FRONTEND_ORIGIN,
    ...config.parsedAllowedOrigins,
  ]),
]

// Optional trusted proxy configuration (for Heroku, Render, AWS ALB, Cloudflare, etc.)
if (config.TRUST_PROXY) {
  app.set('trust proxy', config.TRUST_PROXY === 'true' ? 1 : config.TRUST_PROXY)
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true)
        return
      }
      const isAllowed = allowedOrigins.includes(origin) ||
        (config.NODE_ENV !== 'production' && (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')))

      if (isAllowed) {
        callback(null, true)
      } else {
        callback(new Error('Blocked by CORS policy: Untrusted origin.'))
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-Request-Id', 'X-Requested-With', 'Authorization'],
  }),
)

// 3. Cookie parser & Body limits
app.use(cookieParser())
app.use(express.json({ limit: '500kb' }))

// 4. Rate limiters
const apiLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many evaluation requests from this client. Please wait a moment before trying again.',
  },
})

// Re-export scoped authLimiter for backward compatibility
export { authLimiter } from './modules/auth/middleware/authRateLimiters.js'

// Attach Request ID & Operational Metrics middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  metrics.incHttpRequests()
  const reqId = req.headers['x-request-id'] || `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
  res.setHeader('X-Request-Id', reqId)

  res.on('finish', () => {
    if (res.statusCode >= 400) {
      metrics.incHttpErrors()
    }
  })

  next()
})

// CSRF Defense Middleware for state-changing requests
app.use((req: Request, res: Response, next: NextFunction): void => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.headers.origin || req.headers.referer
    if (origin) {
      const isAllowed = allowedOrigins.some((o) => origin.startsWith(o)) ||
        (config.NODE_ENV !== 'production' && (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')))
      if (!isAllowed && config.NODE_ENV === 'production') {
        res.status(403).json({ error: 'CSRF validation failed: Untrusted origin.', code: 'CSRF_REJECTED' })
        return
      }
    }
  }
  next()
})

// Cache-Control Isolation Middleware for private account routes
const privateCacheIsolation = (_req: Request, res: Response, next: NextFunction): void => {
  res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate')
  res.setHeader('Pragma', 'no-cache')
  res.setHeader('Expires', '0')
  next()
}

// Database Readiness Gate Middleware
export const requireDatabase = (_req: Request, res: Response, next: NextFunction): void => {
  const health = getDatabaseHealth()
  if (!health.isReady) {
    res.status(503).json({
      error: 'Database service unavailable. PostgreSQL connection failed or storage is not ready.',
      code: 'DB_UNAVAILABLE',
      mode: health.mode,
      details: health.error,
    })
    return
  }
  next()
}

// ── Health & Diagnostics Routes ──────────────────────────────────────────────

// GET /api/v1/health (Detailed Status & Database Readiness)
app.get('/api/v1/health', (_req: Request, res: Response) => {
  const providerInfo = evaluationService.getProviderInfo()
  const dbHealth = getDatabaseHealth()
  const isHealthy = dbHealth.isReady

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    version: '1.0.0',
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      ready: dbHealth.isReady,
      mode: dbHealth.mode,
      latencyMs: dbHealth.latencyMs,
      error: dbHealth.error,
    },
    aiProvider: {
      name: providerInfo.provider,
      model: providerInfo.model,
      configured: providerInfo.isConfigured,
      mode: providerInfo.isConfigured ? 'deep_ai_ready' : 'quick_only',
    },
  })
})

// GET /api/v1/health/live (Process Liveness Probe)
app.get('/api/v1/health/live', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'alive',
    uptimeSeconds: Math.floor(process.uptime()),
  })
})

// GET /api/v1/health/ready (Database Readiness Probe)
app.get('/api/v1/health/ready', (_req: Request, res: Response) => {
  const dbHealth = getDatabaseHealth()
  if (dbHealth.isReady) {
    res.status(200).json({
      status: 'ready',
      database: dbHealth,
    })
  } else {
    res.status(503).json({
      status: 'not_ready',
      database: dbHealth,
    })
  }
})

// POST /api/v1/evaluations (Deep AI Evaluation)
app.post('/api/v1/evaluations', apiLimiter, async (req: Request, res: Response): Promise<void> => {
  const parsed = evaluationRequestSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid evaluation request payload',
      details: parsed.error.format(),
    })
    return
  }

  try {
    const result = await evaluationService.evaluate(parsed.data)
    res.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Evaluation service error'
    const status = message.includes('not configured') ? 503 : 500
    res.status(status).json({
      error: message,
      code: status === 503 ? 'AI_PROVIDER_UNCONFIGURED' : 'EVALUATION_FAILED',
    })
  }
})

// Reconciled legacy endpoint support: POST /api/evaluate -> maps to /api/v1/evaluations
app.post('/api/evaluate', apiLimiter, async (req: Request, res: Response): Promise<void> => {
  const body = {
    ...req.body,
    essayText: req.body.essayText || req.body.essayContent || '',
  }
  const parsed = evaluationRequestSchema.safeParse(body)
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid evaluation request payload',
      details: parsed.error.format(),
    })
    return
  }

  try {
    const result = await evaluationService.evaluate(parsed.data)
    res.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Evaluation service error'
    const status = message.includes('not configured') ? 503 : 500
    res.status(status).json({
      error: message,
      code: status === 503 ? 'AI_PROVIDER_UNCONFIGURED' : 'EVALUATION_FAILED',
    })
  }
})

// POST /api/v1/topics/generate
app.post('/api/v1/topics/generate', apiLimiter, async (req: Request, res: Response): Promise<void> => {
  const parsed = topicGenerateRequestSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid topic generation request',
      details: parsed.error.format(),
    })
    return
  }

  try {
    const topic = await topicService.generateTopic(parsed.data)
    res.json(topic)
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Topic generation failed',
    })
  }
})

// ── Phase 5 Routes with Database Readiness & Cache Isolation ────────────────
app.use('/api/v1/auth', requireDatabase, privateCacheIsolation, authRouter)
app.use('/api/v1/profile', requireDatabase, privateCacheIsolation, profileRouter)
app.use('/api/v1/writing', requireDatabase, privateCacheIsolation, writingRouter)
app.use('/api/v1/typing', requireDatabase, privateCacheIsolation, typingRouter)
app.use('/api/v1/migration', requireDatabase, privateCacheIsolation, migrationRouter)
app.use('/api/v1/social', requireDatabase, privateCacheIsolation, socialRouter)
app.use('/api/v1/multiplayer', requireDatabase, privateCacheIsolation, multiplayerRouter)
app.use('/api/v1/garage', requireDatabase, privateCacheIsolation, garageRouter)
app.use('/api/v1/analytics', requireDatabase, privateCacheIsolation, analyticsRouter)
app.use('/api/v1/competitive', requireDatabase, competitiveRouter)

// Backward-compatible auth routes
app.use('/api/auth', requireDatabase, privateCacheIsolation, authRouter)

// GET /api/v1/metrics (Lightweight Operational Metrics)
app.get('/api/v1/metrics', (_req: Request, res: Response) => {
  res.json(metrics.getSnapshot())
})

// ── Production Frontend Static File Serving & SPA Fallback ───────────────────
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
// Check both ../../dist (running from server/src or server/dist) and ../dist
const clientDistCandidates = [
  path.resolve(__dirname, '../../dist'),
  path.resolve(__dirname, '../dist'),
  path.resolve(process.cwd(), 'dist'),
]
const clientDistPath = clientDistCandidates.find((dir) => fs.existsSync(path.join(dir, 'index.html')))

if (clientDistPath) {
  logger.info('HttpServer', `Serving compiled frontend bundle from: ${clientDistPath}`)
  app.use(express.static(clientDistPath, {
    maxAge: '1d',
    index: false, // Handle index serving in catch-all for proper SPA routing
  }))

  // SPA Fallback: serve index.html for all non-API GET requests
  app.get('*', (req: Request, res: Response, next: NextFunction): void => {
    // Never intercept API routes or socket endpoints
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      res.status(404).json({
        error: 'API endpoint not found',
        code: 'NOT_FOUND',
        path: req.path,
      })
      return
    }
    const indexPath = path.join(clientDistPath, 'index.html')
    res.sendFile(indexPath, (err) => {
      if (err) {
        next(err)
      }
    })
  })
} else {
  // Missing API endpoint catch-all when no frontend bundle is mounted
  app.all('/api/*', (req: Request, res: Response) => {
    res.status(404).json({
      error: 'API endpoint not found',
      code: 'NOT_FOUND',
      path: req.path,
    })
  })
}

// 5. Centralized Error Handler
app.use((err: unknown, req: Request, res: Response, _next: unknown) => {
  const reqId = res.getHeader('X-Request-Id') as string | undefined
  logger.error('HttpServer', 'Unhandled server exception', {
    reqId,
    method: req.method,
    url: req.originalUrl,
    error: err,
  })
  res.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_SERVER_ERROR',
    requestId: reqId,
  })
})
