import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { db } from '../../../db/databaseStore.js'
import { requireAuth } from '../../auth/middleware/authMiddleware.js'

export const migrationRouter = Router()

const importBatchSchema = z.object({
  clientImportId: z.string().min(1, 'Client import UUID required for idempotency'),
  writingSessions: z
    .array(
      z.object({
        id: z.string(),
        topic: z.string(),
        category: z.string(),
        difficulty: z.string().optional(),
        essayText: z.string(),
        duration: z.number().nonnegative(),
        metrics: z.record(z.unknown()),
        evaluation: z
          .object({
            provider: z.string(),
            model: z.string(),
            rubricVersion: z.string(),
            evaluationType: z.string(),
            overallScore: z.number(),
            criteria: z.record(z.unknown()),
            annotations: z.array(z.unknown()).optional(),
          })
          .optional(),
        completedAt: z.string().datetime().optional(),
      }),
    )
    .default([]),
  typingSessions: z
    .array(
      z.object({
        id: z.string(),
        mode: z.string(),
        passageId: z.string(),
        passageVersion: z.number().optional(),
        duration: z.number().nonnegative(),
        grossWpm: z.number().nonnegative(),
        correctWpm: z.number().nonnegative(),
        netWpm: z.number().nonnegative(),
        accuracy: z.number(),
        consistency: z.number(),
        metrics: z.record(z.unknown()).optional(),
        raceResult: z
          .object({
            difficulty: z.string(),
            finishPosition: z.number(),
            completionTime: z.number(),
          })
          .optional(),
        completedAt: z.string().datetime().optional(),
      }),
    )
    .default([]),
  preferences: z.record(z.unknown()).optional(),
})

// POST /api/v1/migration/import
migrationRouter.post('/import', requireAuth, async (req: Request, res: Response) => {
  try {
    const parsed = importBatchSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.format() })
      return
    }

    const { clientImportId, writingSessions, typingSessions, preferences } = parsed.data
    const userId = req.user!.id

    // Check idempotency: If this batch was already imported, return duplicate status safely
    const alreadyImported = await db.hasBatchBeenImported(userId, clientImportId)
    if (alreadyImported) {
      res.json({
        success: true,
        idempotentSkip: true,
        message: 'Batch was previously imported. No duplicate records created.',
        importedWritingCount: 0,
        importedTypingCount: 0,
      })
      return
    }

    let writingCount = 0
    let typingCount = 0

    // 1. Import Writing Sessions and evaluations
    for (const w of writingSessions) {
      const saved = await db.saveWritingSession(userId, {
        clientSessionId: w.id,
        topic: w.topic,
        category: w.category,
        difficulty: w.difficulty,
        essayText: w.essayText,
        duration: w.duration,
        metrics: w.metrics,
        completedAt: w.completedAt ? new Date(w.completedAt) : undefined,
      })
      writingCount++

      if (w.evaluation) {
        await db.saveEvaluation(saved.id, w.evaluation)
      }
    }

    // 2. Import Typing Sessions and race results
    for (const t of typingSessions) {
      await db.saveTypingSession(userId, {
        clientSessionId: t.id,
        mode: t.mode,
        passageId: t.passageId,
        passageVersion: t.passageVersion,
        duration: t.duration,
        grossWpm: t.grossWpm,
        correctWpm: t.correctWpm,
        netWpm: t.netWpm,
        accuracy: t.accuracy,
        consistency: t.consistency,
        metrics: t.metrics,
        raceResult: t.raceResult,
        completedAt: t.completedAt ? new Date(t.completedAt) : undefined,
      })
      typingCount++
    }

    // 3. Update Preferences if supplied
    if (preferences && Object.keys(preferences).length > 0) {
      await db.updatePreferences(userId, {
        writingPreferences: (preferences.writingPreferences as Record<string, unknown>) ?? {},
        typingPreferences: (preferences.typingPreferences as Record<string, unknown>) ?? {},
        graphicsPreferences: (preferences.graphicsPreferences as Record<string, unknown>) ?? {},
        audioPreferences: (preferences.audioPreferences as Record<string, unknown>) ?? {},
      })
    }

    // 4. Record batch completion
    await db.recordImportBatch(userId, clientImportId, writingCount + typingCount)

    res.status(201).json({
      success: true,
      idempotentSkip: false,
      message: 'Guest data successfully migrated to cloud account.',
      importedWritingCount: writingCount,
      importedTypingCount: typingCount,
    })
  } catch (error) {
    console.error('Migration error:', error)
    res.status(500).json({ error: 'Failed to migrate guest records.' })
  }
})
