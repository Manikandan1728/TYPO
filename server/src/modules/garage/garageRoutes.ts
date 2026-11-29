/**
 * Garage REST API Routes — Phase 7
 *
 * Endpoints:
 *   GET  /api/v1/garage/progression          — player XP, level, credits, streak
 *   GET  /api/v1/garage/inventory            — owned cosmetics, loadout, unlocked vehicles
 *   GET  /api/v1/garage/achievements         — all achievement states with progress
 *   GET  /api/v1/garage/goals/today          — today's completed daily goals
 *   POST /api/v1/garage/cosmetics/purchase   — purchase a cosmetic
 *   PUT  /api/v1/garage/loadout              — save equipped loadout
 *
 * All routes require an authenticated session (HttpOnly cookie).
 */

import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { requireAuth } from '../auth/middleware/authMiddleware.js'
import { prisma } from '../../db/prisma.js'
import {
  ensurePlayerProgression,
  getProgression,
  getTodayGoalCompletions,
} from './progressionService.js'
import {
  purchaseCosmetic,
  saveLoadout,
  getPlayerInventory,
} from './inventoryService.js'
import { ACHIEVEMENT_CATALOG, getAchievement } from '../../data/achievementCatalog.js'
import { COSMETIC_CATALOG } from '../../data/cosmeticCatalog.js'
import { DAILY_GOALS } from '../../data/progressionConfig.js'

export const garageRouter = Router()

// ── GET /progression ─────────────────────────────────────────────────

garageRouter.get('/progression', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.session!.userId
    await ensurePlayerProgression(userId)
    const progression = await getProgression(userId)
    res.json({ progression })
  } catch (err) {
    console.error('[Garage] /progression error', err)
    res.status(500).json({ error: 'Failed to load progression' })
  }
})

// ── GET /inventory ────────────────────────────────────────────────────

garageRouter.get('/inventory', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.session!.userId
    await ensurePlayerProgression(userId)
    const progression = await getProgression(userId)
    const inventory = await getPlayerInventory(userId, progression.level)
    res.json({ inventory })
  } catch (err) {
    console.error('[Garage] /inventory error', err)
    res.status(500).json({ error: 'Failed to load inventory' })
  }
})

// ── GET /achievements ─────────────────────────────────────────────────

garageRouter.get('/achievements', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.session!.userId

    const unlocks = await prisma.playerAchievementUnlock.findMany({
      where: { userId },
      select: { achievementId: true, unlockedAt: true, progress: true },
    })
    const unlockMap = new Map(unlocks.map((u) => [u.achievementId, u]))

    const achievements = ACHIEVEMENT_CATALOG.map((def) => {
      const unlock = unlockMap.get(def.id)
      return {
        ...def,
        unlocked: !!unlock,
        unlockedAt: unlock?.unlockedAt ?? null,
        currentProgress: unlock?.progress ?? 0,
      }
    })

    res.json({ achievements })
  } catch (err) {
    console.error('[Garage] /achievements error', err)
    res.status(500).json({ error: 'Failed to load achievements' })
  }
})

// ── GET /goals/today ─────────────────────────────────────────────────

garageRouter.get('/goals/today', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.session!.userId
    const completed = await getTodayGoalCompletions(userId)
    const goals = DAILY_GOALS.map((g) => ({
      ...g,
      completedToday: completed.includes(g.id),
    }))
    res.json({ goals })
  } catch (err) {
    console.error('[Garage] /goals/today error', err)
    res.status(500).json({ error: 'Failed to load daily goals' })
  }
})

// ── POST /cosmetics/purchase ──────────────────────────────────────────

const purchaseSchema = z.object({
  cosmeticId: z.string().min(1).max(100),
})

garageRouter.post('/cosmetics/purchase', requireAuth, async (req: Request, res: Response) => {
  const parse = purchaseSchema.safeParse(req.body)
  if (!parse.success) {
    res.status(400).json({ error: 'Invalid request', details: parse.error.issues })
    return
  }

  try {
    const userId = req.session!.userId
    await ensurePlayerProgression(userId)
    const progression = await getProgression(userId)

    const result = await purchaseCosmetic(userId, parse.data.cosmeticId, progression.level)

    if (!result.success) {
      const statusMap: Record<string, number> = {
        ITEM_NOT_FOUND: 404,
        ITEM_NOT_AVAILABLE: 404,
        INSUFFICIENT_LEVEL: 403,
        ACHIEVEMENT_REQUIRED: 403,
        ALREADY_OWNED: 409,
        INSUFFICIENT_CREDITS: 402,
        TRANSACTION_FAILED: 500,
      }
      const status = statusMap[result.error] ?? 400
      res.status(status).json({ error: result.error, message: result.message })
      return
    }

    res.json({ purchase: result })
  } catch (err) {
    console.error('[Garage] /cosmetics/purchase error', err)
    res.status(500).json({ error: 'Purchase failed' })
  }
})

// ── PUT /loadout ──────────────────────────────────────────────────────

const loadoutSchema = z.object({
  equippedVehicle: z.string().optional(),
  bodyPaintId: z.string().optional(),
  wheelStyleId: z.string().optional(),
  wheelColorId: z.string().optional(),
  liveryId: z.string().optional(),
  underglow: z.string().nullable().optional(),
  exhaustEffectId: z.string().nullable().optional(),
  boostTrailId: z.string().nullable().optional(),
  smokeColorId: z.string().nullable().optional(),
})

garageRouter.put('/loadout', requireAuth, async (req: Request, res: Response) => {
  const parse = loadoutSchema.safeParse(req.body)
  if (!parse.success) {
    res.status(400).json({ error: 'Invalid loadout data', details: parse.error.issues })
    return
  }

  try {
    const userId = req.session!.userId
    await ensurePlayerProgression(userId)
    const progression = await getProgression(userId)

    const result = await saveLoadout(userId, parse.data, progression.level)

    if (!result.success) {
      const status =
        result.error === 'VEHICLE_LOCKED' || result.error === 'COSMETIC_NOT_OWNED' ? 403 : 400
      res.status(status).json({ error: result.error, message: result.message })
      return
    }

    res.json({ success: true })
  } catch (err) {
    console.error('[Garage] /loadout error', err)
    res.status(500).json({ error: 'Failed to save loadout' })
  }
})

// ── GET /catalog ──────────────────────────────────────────────────────
// Public endpoint — available to guests to browse the catalog

garageRouter.get('/catalog', async (_req: Request, res: Response) => {
  res.json({ cosmetics: COSMETIC_CATALOG })
})
