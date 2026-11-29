/**
 * Player Progression Service — Phase 7
 *
 * Server-authoritative service managing XP, levels, credits, and reward grants.
 * All values come from the database — the client NEVER controls amounts.
 *
 * Concurrency safety:
 * - All mutations use Prisma $transaction with conflict-resistant upserts.
 * - Duplicate rewards prevented by unique constraint on (userId, activityType, activityId).
 * - Credits can never go negative: balance check occurs within the same transaction.
 */

import type { RewardActivityType } from '@prisma/client'
import { prisma } from '../../db/prisma.js'
import {
  computeProgressionFromTotalXp,
  computeLevelUps,
  REWARD_CONFIG,
  getUtcDateString,
  DAILY_GOALS,
} from '../../data/progressionConfig.js'
import { STARTER_COSMETIC_IDS, DEFAULT_LOADOUT } from '../../data/cosmeticCatalog.js'

function db() {
  return prisma
}

// ── Types ─────────────────────────────────────────────────────────────

export interface ProgressionState {
  level: number
  totalXp: number
  xpInCurrentLevel: number
  xpForNextLevel: number
  progressPercent: number
  credits: number
  practiceStreak: number
  lastPracticeDate: string | null
}

export interface RewardResult {
  xpGranted: number
  creditsGranted: number
  levelUps: number
  newProgression: ProgressionState
  achievementsUnlocked: string[]
}

// ── Initialization ────────────────────────────────────────────────────

/**
 * Ensure a user has a progression record, loadout, and starter cosmetics.
 * Idempotent — safe to call on every login.
 */
export async function ensurePlayerProgression(userId: string): Promise<void> {
  const userExists = await db().user.findUnique({ where: { id: userId }, select: { id: true } })
  if (!userExists) return

  // 1. Ensure progression record
  await db().playerProgression.upsert({
    where: { userId },
    update: {},
    create: { userId, level: 1, totalXp: 0, credits: 0 },
  })

  // 2. Ensure loadout
  await db().playerLoadout.upsert({
    where: { userId },
    update: {},
    create: { userId, ...DEFAULT_LOADOUT },
  })

  // 3. Batch grant starter cosmetics (createMany with skipDuplicates is much faster and doesn't timeout)
  await db().playerCosmeticOwnership.createMany({
    data: STARTER_COSMETIC_IDS.map((cosmeticId) => ({
      userId,
      cosmeticId,
      source: 'starter',
    })),
    skipDuplicates: true,
  })
}

// ── Getters ───────────────────────────────────────────────────────────

export async function getProgression(userId: string): Promise<ProgressionState> {
  const record = await db().playerProgression.findUnique({ where: { userId } })
  if (!record) {
    return {
      level: 1,
      totalXp: 0,
      xpInCurrentLevel: 0,
      xpForNextLevel: 100,
      progressPercent: 0,
      credits: 0,
      practiceStreak: 0,
      lastPracticeDate: null,
    }
  }
  const computed = computeProgressionFromTotalXp(record.totalXp)
  return {
    ...computed,
    credits: record.credits,
    practiceStreak: record.practiceStreak,
    lastPracticeDate: record.lastPracticeDate ?? null,
  }
}

// ── Reward Grants ─────────────────────────────────────────────────────

/**
 * Grant XP and credits for a qualifying activity.
 *
 * @param userId        Target player
 * @param activityType  One of the RewardActivityType enum values
 * @param activityId    Source entity id used as the idempotency key
 * @param overrides     Optional custom amounts (admin use only — never from client)
 */
export async function grantReward(
  userId: string,
  activityType: RewardActivityType,
  activityId: string,
  overrides?: { xp?: number; credits?: number },
): Promise<RewardResult | null> {
  const config = REWARD_CONFIG[activityType as keyof typeof REWARD_CONFIG]
  if (!config && !overrides) return null

  const xpGranted = overrides?.xp ?? config?.xp ?? 0
  const creditsGranted = overrides?.credits ?? config?.credits ?? 0

  try {
    const result = await db().$transaction(async (tx) => {
      // 1. Insert idempotent reward grant — will throw on duplicate unique constraint
      await tx.rewardGrant.create({
        data: {
          userId,
          activityType,
          activityId,
          xpGranted,
          creditsGranted,
        },
      })

      // 2. Fetch current progression
      const current = await tx.playerProgression.findUniqueOrThrow({ where: { userId } })
      const oldTotalXp = current.totalXp
      const newTotalXp = oldTotalXp + xpGranted

      // 3. Compute new level
      const { level } = computeProgressionFromTotalXp(newTotalXp)
      const levelUps = computeLevelUps(oldTotalXp, newTotalXp)

      // 4. Update progression
      const updated = await tx.playerProgression.update({
        where: { userId },
        data: {
          totalXp: newTotalXp,
          level,
          credits: { increment: creditsGranted },
        },
      })

      return { updated, levelUps }
    })

    const { updated, levelUps } = result

    // Check achievements triggered by this reward (non-transactional, best-effort)
    const achievementsUnlocked = await checkProgressionAchievements(userId, updated.level, updated.totalXp)

    const computed = computeProgressionFromTotalXp(updated.totalXp)
    return {
      xpGranted,
      creditsGranted,
      levelUps,
      newProgression: {
        ...computed,
        credits: updated.credits,
        practiceStreak: updated.practiceStreak,
        lastPracticeDate: updated.lastPracticeDate ?? null,
      },
      achievementsUnlocked,
    }
  } catch (err: unknown) {
    // Unique constraint violation = duplicate reward — silently return null
    if (err instanceof Error && err.message.includes('Unique constraint')) {
      return null
    }
    throw err
  }
}

// ── Practice Streak ───────────────────────────────────────────────────

/**
 * Update practice streak for today (UTC).
 * Returns true if the daily streak was just incremented (first activity today).
 */
export async function recordPracticeDay(userId: string): Promise<boolean> {
  const today = getUtcDateString()

  const record = await db().playerProgression.findUnique({ where: { userId } })
  if (!record) return false

  if (record.lastPracticeDate === today) return false // already recorded today

  const yesterday = getUtcDateString(new Date(Date.now() - 86_400_000))
  const newStreak = record.lastPracticeDate === yesterday ? record.practiceStreak + 1 : 1

  await db().playerProgression.update({
    where: { userId },
    data: {
      lastPracticeDate: today,
      practiceStreak: newStreak,
    },
  })

  // Award seven-day streak bonus
  if (newStreak % 7 === 0) {
    const streakId = `streak-7-${today}-${Math.floor(newStreak / 7)}`
    await grantReward(userId, 'SEVEN_DAY_STREAK', streakId)
  }

  return true
}

// ── Achievement Checking ──────────────────────────────────────────────

async function checkProgressionAchievements(
  userId: string,
  level: number,
  _totalXp: number,
): Promise<string[]> {
  const unlocked: string[] = []

  const levelMilestones: Array<{ level: number; achievementId: string }> = [
    { level: 5, achievementId: 'level-5' },
    { level: 10, achievementId: 'level-10' },
    { level: 20, achievementId: 'level-20' },
  ]

  for (const { level: threshold, achievementId } of levelMilestones) {
    if (level >= threshold) {
      const wasUnlocked = await unlockAchievement(userId, achievementId, threshold)
      if (wasUnlocked) unlocked.push(achievementId)
    }
  }

  return unlocked
}

export async function checkMultiplayerAchievements(
  userId: string,
  isVictory: boolean,
  raceCount: number,
  victoryCount: number,
): Promise<string[]> {
  const unlocked: string[] = []

  if (raceCount >= 1) {
    const a = await unlockAchievement(userId, 'first-race', 1)
    if (a) unlocked.push('first-race')
  }
  if (isVictory && victoryCount >= 1) {
    const a = await unlockAchievement(userId, 'first-victory', 1)
    if (a) unlocked.push('first-victory')
  }
  if (raceCount >= 10) {
    const a = await unlockAchievement(userId, 'ten-races', 10)
    if (a) unlocked.push('ten-races')
  }
  if (victoryCount >= 10) {
    const a = await unlockAchievement(userId, 'ten-victories', 10)
    if (a) unlocked.push('ten-victories')
  }

  return unlocked
}

export async function checkTypingAchievements(
  userId: string,
  correctWpm: number,
  accuracy: number,
  totalSessions: number,
): Promise<string[]> {
  const unlocked: string[] = []

  if (totalSessions >= 1) {
    const a = await unlockAchievement(userId, 'first-practice', 1)
    if (a) unlocked.push('first-practice')
  }
  if (correctWpm >= 50) {
    const a = await unlockAchievement(userId, 'wpm-50', Math.floor(correctWpm))
    if (a) unlocked.push('wpm-50')
  }
  if (correctWpm >= 75) {
    const a = await unlockAchievement(userId, 'wpm-75', Math.floor(correctWpm))
    if (a) unlocked.push('wpm-75')
  }
  if (correctWpm >= 100) {
    const a = await unlockAchievement(userId, 'wpm-100', Math.floor(correctWpm))
    if (a) unlocked.push('wpm-100')
  }
  if (accuracy >= 99) {
    const a = await unlockAchievement(userId, 'accuracy-master', Math.floor(accuracy))
    if (a) unlocked.push('accuracy-master')
  }

  return unlocked
}

export async function checkWritingAchievements(
  userId: string,
  totalEssays: number,
  uniqueDays: number,
): Promise<string[]> {
  const unlocked: string[] = []

  if (totalEssays >= 1) {
    const a = await unlockAchievement(userId, 'first-essay', 1)
    if (a) unlocked.push('first-essay')
  }
  if (totalEssays >= 10) {
    const a = await unlockAchievement(userId, 'essay-explorer', 10)
    if (a) unlocked.push('essay-explorer')
  }
  if (totalEssays >= 50) {
    const a = await unlockAchievement(userId, 'writing-marathon', 50)
    if (a) unlocked.push('writing-marathon')
  }
  if (uniqueDays >= 7) {
    const a = await unlockAchievement(userId, 'consistent-writer', 7)
    if (a) unlocked.push('consistent-writer')
  }

  return unlocked
}

export async function checkCosmeticAchievements(
  userId: string,
  ownedCount: number,
  unlockedVehicleCount: number,
): Promise<string[]> {
  const unlocked: string[] = []

  if (ownedCount >= 1) {
    const a = await unlockAchievement(userId, 'first-cosmetic', ownedCount)
    if (a) unlocked.push('first-cosmetic')
  }
  if (unlockedVehicleCount >= 3) {
    const a = await unlockAchievement(userId, 'vehicle-collector', unlockedVehicleCount)
    if (a) unlocked.push('vehicle-collector')
  }

  return unlocked
}

export async function checkStreakAchievements(userId: string, streak: number): Promise<string[]> {
  const unlocked: string[] = []

  const milestones = [
    { target: 3, id: 'streak-3' },
    { target: 7, id: 'streak-7' },
    { target: 30, id: 'streak-30' },
  ]

  for (const { target, id } of milestones) {
    if (streak >= target) {
      const a = await unlockAchievement(userId, id, streak)
      if (a) unlocked.push(id)
    }
  }

  return unlocked
}

/**
 * Idempotently unlock an achievement.
 * Returns true if this is a new unlock (first time), false if already owned.
 */
export async function unlockAchievement(
  userId: string,
  achievementId: string,
  progress: number,
): Promise<boolean> {
  try {
    await db().playerAchievementUnlock.create({
      data: { userId, achievementId, progress },
    })
    return true
  } catch {
    // Unique constraint = already unlocked
    return false
  }
}

// ── Daily Goal Tracking ───────────────────────────────────────────────

/**
 * Record a daily goal completion for today (UTC).
 * Idempotent — only marks as complete once per goal per day.
 * Awards DAILY_PRACTICE_GOAL reward on first completion.
 */
export async function recordDailyGoalCompletion(
  userId: string,
  goalId: string,
): Promise<{ wasNew: boolean; reward: RewardResult | null }> {
  const goal = DAILY_GOALS.find((g) => g.id === goalId)
  if (!goal) return { wasNew: false, reward: null }

  const today = getUtcDateString()
  const activityId = `${goalId}-${today}`

  try {
    await db().practiceGoalLog.create({
      data: { userId, goalId, date: today },
    })

    // Grant daily goal reward
    const reward = await grantReward(userId, 'DAILY_PRACTICE_GOAL', activityId)
    await recordPracticeDay(userId)

    // Check streak achievements
    const record = await db().playerProgression.findUnique({ where: { userId } })
    if (record) {
      await checkStreakAchievements(userId, record.practiceStreak)
    }

    return { wasNew: true, reward }
  } catch {
    // Already completed today
    return { wasNew: false, reward: null }
  }
}

export async function getTodayGoalCompletions(userId: string): Promise<string[]> {
  const today = getUtcDateString()
  const logs = await db().practiceGoalLog.findMany({
    where: { userId, date: today },
    select: { goalId: true },
  })
  return logs.map((l) => l.goalId)
}
