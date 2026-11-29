/**
 * Wordpace Player Progression System — Phase 7
 *
 * Shared calculation contract used by both server-side services and
 * frontend presentation components. The server is authoritative for all values.
 *
 * Level curve: XP required to advance from level L = 100 + 25 × (L − 1)
 *
 * Level 1 → 2: 100 XP
 * Level 2 → 3: 125 XP
 * Level 3 → 4: 150 XP
 * ...
 * Level 49 → 50: 1300 XP
 */

export const MAX_LEVEL = 50

/** XP required to go from level L to level L+1 */
export function xpForLevel(level: number): number {
  if (level >= MAX_LEVEL) return Infinity
  return 100 + 25 * (level - 1)
}

/**
 * Total XP required to reach a given level from scratch (from level 1).
 * Summing the arithmetic series: 100L + 25·L·(L-1)/2
 */
export function totalXpForLevel(targetLevel: number): number {
  if (targetLevel <= 1) return 0
  const L = targetLevel - 1 // number of level-ups needed
  return 100 * L + (25 * L * (L - 1)) / 2
}

/** Compute level and XP state from total lifetime XP */
export function computeProgressionFromTotalXp(totalXp: number): {
  level: number
  totalXp: number
  xpInCurrentLevel: number
  xpForNextLevel: number
  progressPercent: number
} {
  let level = 1
  let remaining = totalXp

  while (level < MAX_LEVEL) {
    const needed = xpForLevel(level)
    if (remaining < needed) break
    remaining -= needed
    level++
  }

  const xpForNextLevel = level >= MAX_LEVEL ? 0 : xpForLevel(level)
  const progressPercent =
    xpForNextLevel > 0 ? Math.min(100, Math.floor((remaining / xpForNextLevel) * 100)) : 100

  return {
    level,
    totalXp,
    xpInCurrentLevel: remaining,
    xpForNextLevel,
    progressPercent,
  }
}

/** Determine how many levels were gained going from oldXp to newXp */
export function computeLevelUps(oldTotalXp: number, newTotalXp: number): number {
  const { level: oldLevel } = computeProgressionFromTotalXp(oldTotalXp)
  const { level: newLevel } = computeProgressionFromTotalXp(newTotalXp)
  return Math.max(0, newLevel - oldLevel)
}

// ── Reward Configuration ─────────────────────────────────────────────

export const REWARD_CONFIG = {
  SOLO_TYPING_SESSION: { xp: 20, credits: 10 },
  MULTIPLAYER_RACE_COMPLETE: { xp: 50, credits: 25 },
  MULTIPLAYER_RACE_VICTORY: { xp: 25, credits: 15 }, // bonus on top of complete
  ESSAY_SUBMISSION: { xp: 40, credits: 20 },
  DAILY_PRACTICE_GOAL: { xp: 30, credits: 15 },
  SEVEN_DAY_STREAK: { xp: 150, credits: 75 },
} as const

export type RewardActivityType = keyof typeof REWARD_CONFIG

// ── Daily Goals ───────────────────────────────────────────────────────

export interface DailyGoalDefinition {
  readonly id: string
  readonly name: string
  readonly description: string
  /** Activity type to track */
  readonly activityType: 'essay' | 'typing' | 'race'
  /** Number of activities required */
  readonly required: number
}

export const DAILY_GOALS: readonly DailyGoalDefinition[] = [
  {
    id: 'daily-essay',
    name: 'Daily Writer',
    description: 'Complete 1 essay in the Writing Studio.',
    activityType: 'essay',
    required: 1,
  },
  {
    id: 'daily-typing',
    name: 'Daily Practice',
    description: 'Complete 3 typing sessions in the Arena.',
    activityType: 'typing',
    required: 3,
  },
  {
    id: 'daily-race',
    name: 'Daily Racer',
    description: 'Complete 1 multiplayer race (DNF counts as incomplete).',
    activityType: 'race',
    required: 1,
  },
]

export function getDailyGoal(id: string): DailyGoalDefinition | undefined {
  return DAILY_GOALS.find((g) => g.id === id)
}

/** Get current UTC date string "YYYY-MM-DD" */
export function getUtcDateString(date?: Date): string {
  const d = date ?? new Date()
  return d.toISOString().slice(0, 10)
}
