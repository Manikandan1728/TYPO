import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { db } from '../../../db/databaseStore.js'
import { requireAuth } from '../../auth/middleware/authMiddleware.js'
import {
  ensurePlayerProgression,
  grantReward,
  recordPracticeDay,
  recordDailyGoalCompletion,
  checkWritingAchievements,
} from '../../garage/progressionService.js'

export const writingRouter = Router()

const saveWritingSessionSchema = z.object({
  clientSessionId: z.string().optional(),
  topic: z.string().min(1, 'Topic is required'),
  category: z.string().min(1, 'Category is required'),
  difficulty: z.string().default('medium'),
  essayText: z.string(),
  duration: z.number().nonnegative(),
  metrics: z.record(z.unknown()),
  completedAt: z.string().datetime().optional(),
  evaluationStatus: z.enum(['evaluated', 'insufficient_content', 'non_evaluable', 'evaluation_failed']).optional(),
  isEvaluable: z.boolean().optional(),
})

const saveEvaluationSchema = z.object({
  provider: z.string().min(1),
  model: z.string().min(1),
  rubricVersion: z.string().min(1),
  evaluationType: z.string().min(1),
  overallScore: z.number().nullable().optional(),
  criteria: z.record(z.unknown()).or(z.array(z.unknown())),
  annotations: z.array(z.unknown()).optional(),
  evaluationStatus: z.string().optional(),
  isEvaluable: z.boolean().optional(),
  evaluabilityReason: z.string().optional(),
})

// POST /api/v1/writing/sessions
writingRouter.post('/sessions', requireAuth, async (req: Request, res: Response) => {
  try {
    const parsed = saveWritingSessionSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.format() })
      return
    }

    const data = parsed.data
    const session = await db.saveWritingSession(req.user!.id, {
      ...data,
      completedAt: data.completedAt ? new Date(data.completedAt) : undefined,
    })

    // Phase 7 & 9.2: Award XP & credits ONLY for eligible evaluated essay submissions
    // Prevent random typing or non-evaluable gibberish submissions from farming essay rewards
    let reward = null
    const isEligibleForReward =
      data.evaluationStatus !== 'non_evaluable' &&
      data.evaluationStatus !== 'insufficient_content' &&
      data.isEvaluable !== false

    if (isEligibleForReward) {
      try {
        const userId = req.user!.id
        await ensurePlayerProgression(userId)
        reward = await grantReward(userId, 'ESSAY_SUBMISSION', session.id)
        await recordPracticeDay(userId)
        await recordDailyGoalCompletion(userId, 'daily-essay')

        // Check writing count achievements
        const sessions = await db.getWritingSessionsByUser(userId, { limit: 100, offset: 0 })
        await checkWritingAchievements(userId, sessions.total, 1)
      } catch (progErr) {
        console.warn('[Writing] Error awarding progression reward:', progErr)
      }
    }

    res.status(201).json({ session, reward })
  } catch (error) {
    console.error('Save writing session error:', error)
    res.status(500).json({ error: 'Failed to persist writing session.' })
  }
})

// GET /api/v1/writing/sessions
writingRouter.get('/sessions', requireAuth, async (req: Request, res: Response) => {
  try {
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20))
    const offset = Math.max(0, parseInt(req.query.offset as string) || 0)

    const result = await db.getWritingSessionsByUser(req.user!.id, { limit, offset })
    res.json({
      sessions: result.items,
      total: result.total,
      limit,
      offset,
    })
  } catch (error) {
    console.error('List writing sessions error:', error)
    res.status(500).json({ error: 'Failed to list writing history.' })
  }
})

// GET /api/v1/writing/sessions/:id
writingRouter.get('/sessions/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const session = await db.getWritingSessionById(req.params.id, req.user!.id)
    if (!session) {
      res.status(404).json({ error: 'Writing session not found.' })
      return
    }
    res.json({ session })
  } catch (error) {
    console.error('Get writing session error:', error)
    res.status(500).json({ error: 'Failed to retrieve writing session.' })
  }
})

// DELETE /api/v1/writing/sessions/:id
writingRouter.delete('/sessions/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const success = await db.deleteWritingSession(req.params.id, req.user!.id)
    if (!success) {
      res.status(404).json({ error: 'Writing session not found or already deleted.' })
      return
    }
    res.json({ message: 'Writing session deleted successfully.' })
  } catch (error) {
    console.error('Delete writing session error:', error)
    res.status(500).json({ error: 'Failed to delete writing session.' })
  }
})

// POST /api/v1/writing/sessions/:id/evaluation
writingRouter.post('/sessions/:id/evaluation', requireAuth, async (req: Request, res: Response) => {
  try {
    const sessionId = req.params.id
    const session = await db.getWritingSessionById(sessionId, req.user!.id)
    if (!session) {
      res.status(404).json({ error: 'Writing session not found.' })
      return
    }

    const parsed = saveEvaluationSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.format() })
      return
    }

    const criteriaObj: Record<string, unknown> = Array.isArray(parsed.data.criteria)
      ? (parsed.data.criteria as Record<string, unknown>[]).reduce((acc, curr, idx) => ({
          ...acc,
          [String(curr && typeof curr === 'object' && 'criterion' in curr ? curr.criterion : idx)]: curr,
        }), {})
      : (parsed.data.criteria as Record<string, unknown>)

    const evaluation = await db.saveEvaluation(sessionId, {
      ...parsed.data,
      overallScore: parsed.data.overallScore ?? 0,
      criteria: criteriaObj,
    })
    res.status(201).json({ evaluation })
  } catch (error) {
    console.error('Save evaluation error:', error)
    res.status(500).json({ error: 'Failed to save evaluation.' })
  }
})
