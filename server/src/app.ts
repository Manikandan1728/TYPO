import express, { type Request, type Response } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { config } from './config/env.js'
import { evaluationService } from './modules/evaluation/services/evaluationService.js'
import { topicService } from './modules/topics/services/topicService.js'
import {
  evaluationRequestSchema,
  topicGenerateRequestSchema,
} from './modules/evaluation/schemas/evaluation.schema.js'

export const app = express()

// 1. HTTP Security headers
app.use(helmet())

// 2. Strict CORS policy
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow localhost frontend or same-origin/internal dev tooling
      if (!origin || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
        callback(null, true)
      } else {
        callback(new Error('Blocked by CORS policy'))
      }
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-Request-Id'],
  }),
)

// 3. Body limits
app.use(express.json({ limit: '500kb' }))

// 4. Rate limiting
const apiLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many evaluation requests from this client. Please wait a moment before trying again.',
  },
})

// Attach Request ID middleware
app.use((req: Request, res: Response, next) => {
  const reqId = req.headers['x-request-id'] || `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
  res.setHeader('X-Request-Id', reqId)
  next()
})

// ── Versioned Routes ─────────────────────────────────────────────────────────

// GET /api/v1/health & Provider Info
app.get('/api/v1/health', (_req: Request, res: Response) => {
  const providerInfo = evaluationService.getProviderInfo()
  res.json({
    status: 'ok',
    version: '1.0.0',
    uptimeSeconds: Math.floor(process.uptime()),
    aiProvider: {
      name: providerInfo.provider,
      model: providerInfo.model,
      configured: providerInfo.isConfigured,
      mode: providerInfo.isConfigured ? 'deep_ai_ready' : 'quick_only',
    },
  })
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
  // Support either essayContent or essayText in body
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

// 5. Centralized Error Handler
app.use((err: unknown, _req: Request, res: Response, _next: unknown) => {
  console.error('Unhandled server exception:', err)
  res.status(500).json({
    error: 'Internal server error',
  })
})
