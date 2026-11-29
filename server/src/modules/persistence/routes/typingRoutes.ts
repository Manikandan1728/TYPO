import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { db } from '../../../db/databaseStore.js'
import { requireAuth } from '../../auth/middleware/authMiddleware.js'
import {
  ensurePlayerProgression,
  grantReward,
  recordPracticeDay,
  recordDailyGoalCompletion,
  checkTypingAchievements,
} from '../../garage/progressionService.js'

export const typingRouter = Router()

const saveTypingSessionSchema = z.object({
  clientSessionId: z.string().optional(),
  mode: z.string().min(1),
  passageId: z.string().min(1),
  passageVersion: z.number().int().default(1),
  duration: z.number().positive('Duration must be greater than 0 seconds'),
  grossWpm: z.number().nonnegative().max(350, 'Gross WPM exceeds human limits (anomaly rejected)'),
  correctWpm: z.number().nonnegative().max(350, 'Correct WPM exceeds human limits (anomaly rejected)'),
  netWpm: z.number().nonnegative().max(350, 'Net WPM exceeds human limits (anomaly rejected)'),
  accuracy: z.number().min(0).max(100),
  consistency: z.number().min(0).max(100),
  metrics: z.record(z.unknown()).optional(),
  raceResult: z
    .object({
      difficulty: z.string(),
      finishPosition: z.number().int().min(1).max(10),
      participantCount: z.number().int().default(5),
      completionTime: z.number().nonnegative(),
    })
    .optional(),
  completedAt: z.string().datetime().optional(),
})

// POST /api/v1/typing/sessions
typingRouter.post('/sessions', requireAuth, async (req: Request, res: Response) => {
  try {
    const parsed = saveTypingSessionSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.format() })
      return
    }

    const data = parsed.data
    const result = await db.saveTypingSession(req.user!.id, {
      ...data,
      completedAt: data.completedAt ? new Date(data.completedAt) : undefined,
    })

    // Phase 7: Award XP & credits for eligible solo typing session
    let reward = null
    try {
      const userId = req.user!.id
      await ensurePlayerProgression(userId)
      // Only award if duration is non-trivial (> 5 seconds)
      if (data.duration >= 5) {
        reward = await grantReward(userId, 'SOLO_TYPING_SESSION', result.session.id)
        await recordPracticeDay(userId)
        await recordDailyGoalCompletion(userId, 'daily-typing')
      }

      // Check typing milestones
      const sessions = await db.getTypingSessionsByUser(userId, { limit: 100, offset: 0 })
      await checkTypingAchievements(userId, data.correctWpm, data.accuracy, sessions.total)
    } catch (progErr) {
      console.warn('[Typing] Error awarding progression reward:', progErr)
    }

    res.status(201).json({ ...result, reward })
  } catch (error) {
    console.error('Save typing session error:', error)
    res.status(500).json({ error: 'Failed to persist typing session.' })
  }
})

// GET /api/v1/typing/sessions
typingRouter.get('/sessions', requireAuth, async (req: Request, res: Response) => {
  try {
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20))
    const offset = Math.max(0, parseInt(req.query.offset as string) || 0)
    const mode = typeof req.query.mode === 'string' ? req.query.mode : undefined

    const result = await db.getTypingSessionsByUser(req.user!.id, { limit, offset, mode })
    res.json({
      sessions: result.items,
      total: result.total,
      limit,
      offset,
    })
  } catch (error) {
    console.error('List typing sessions error:', error)
    res.status(500).json({ error: 'Failed to list typing history.' })
  }
})

// GET /api/v1/typing/sessions/:id
typingRouter.get('/sessions/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const session = await db.getTypingSessionById(req.params.id, req.user!.id)
    if (!session) {
      res.status(404).json({ error: 'Typing session not found.' })
      return
    }
    res.json({ session })
  } catch (error) {
    console.error('Get typing session error:', error)
    res.status(500).json({ error: 'Failed to retrieve typing session.' })
  }
})

// DELETE /api/v1/typing/sessions/:id
typingRouter.delete('/sessions/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const success = await db.deleteTypingSession(req.params.id, req.user!.id)
    if (!success) {
      res.status(404).json({ error: 'Typing session not found or already deleted.' })
      return
    }
    res.json({ message: 'Typing session deleted successfully.' })
  } catch (error) {
    console.error('Delete typing session error:', error)
    res.status(500).json({ error: 'Failed to delete typing session.' })
  }
})

// GET /api/v1/typing/records
typingRouter.get('/records', requireAuth, async (req: Request, res: Response) => {
  try {
    const records = await db.getPersonalRecords(req.user!.id)
    res.json({ records })
  } catch (error) {
    console.error('Get personal records error:', error)
    res.status(500).json({ error: 'Failed to retrieve personal records.' })
  }
})
