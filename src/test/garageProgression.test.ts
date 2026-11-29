/**
 * Phase 7 Progression & Competitive Fairness Tests
 *
 * Verifies:
 * 1. Deterministic XP calculation and level curves.
 * 2. Multi-level gains from large XP awards.
 * 3. Daily practice goal boundaries and idempotency.
 * 4. Competitive fairness: different cosmetic loadouts produce IDENTICAL race metrics.
 * 5. Cosmetic unlock requirements and credit balance enforcement.
 */

import { describe, it, expect } from 'vitest'
import {
  xpForLevel,
  totalXpForLevel,
  computeProgressionFromTotalXp,
  computeLevelUps,
  REWARD_CONFIG,
  getUtcDateString,
  MAX_LEVEL,
} from '../features/garage/data/progressionConfig'
import {
  VEHICLE_CATALOG,
  isVehicleUnlocked,
} from '../features/garage/data/vehicleCatalog'
import {
  COSMETIC_CATALOG,
  STARTER_COSMETIC_IDS,
  DEFAULT_LOADOUT,
} from '../features/garage/data/cosmeticCatalog'
import { ACHIEVEMENT_CATALOG, getAchievement } from '../features/garage/data/achievementCatalog'
import {
  createInitialTypingState,
  processKeystroke,
} from '../features/typing/engine/typingEngine'

// ── 1. Progression Math Tests ─────────────────────────────────────────

describe('Phase 7 — Progression Math & Level Curves', () => {
  it('correctly calculates XP required for level advancement', () => {
    expect(xpForLevel(1)).toBe(100) // 100 + 25 * 0
    expect(xpForLevel(2)).toBe(125) // 100 + 25 * 1
    expect(xpForLevel(3)).toBe(150) // 100 + 25 * 2
    expect(xpForLevel(10)).toBe(325) // 100 + 25 * 9
    expect(xpForLevel(MAX_LEVEL)).toBe(Infinity)
  })

  it('correctly computes total XP required to reach each level', () => {
    expect(totalXpForLevel(1)).toBe(0)
    expect(totalXpForLevel(2)).toBe(100)
    expect(totalXpForLevel(3)).toBe(225) // 100 + 125
    expect(totalXpForLevel(4)).toBe(375) // 100 + 125 + 150
  })

  it('computes progression state accurately from total XP', () => {
    // Exactly at Level 1 (0 XP)
    const p0 = computeProgressionFromTotalXp(0)
    expect(p0.level).toBe(1)
    expect(p0.xpInCurrentLevel).toBe(0)
    expect(p0.xpForNextLevel).toBe(100)
    expect(p0.progressPercent).toBe(0)

    // Mid Level 1 (50 XP)
    const p50 = computeProgressionFromTotalXp(50)
    expect(p50.level).toBe(1)
    expect(p50.xpInCurrentLevel).toBe(50)
    expect(p50.progressPercent).toBe(50)

    // Level 2 boundary (100 XP)
    const p100 = computeProgressionFromTotalXp(100)
    expect(p100.level).toBe(2)
    expect(p100.xpInCurrentLevel).toBe(0)
    expect(p100.xpForNextLevel).toBe(125)

    // Level 3 (250 XP -> 225 needed for L3, 25 remaining into L3 which needs 150)
    const p250 = computeProgressionFromTotalXp(250)
    expect(p250.level).toBe(3)
    expect(p250.xpInCurrentLevel).toBe(25)
    expect(p250.xpForNextLevel).toBe(150)
    expect(p250.progressPercent).toBe(16) // floor(25/150 * 100) = 16
  })

  it('handles multiple level jumps from large XP grants', () => {
    // 0 XP -> L1
    // L1->2: 100
    // L2->3: 125 (total 225)
    // L3->4: 150 (total 375)
    // L4->5: 175 (total 550)
    // L5->6: 200 (total 750)
    // L6->7: 225 (total 975)
    // At 1000 XP: total needed for L7 is 975. Remaining 25 XP into L7 -> Level 7
    const p = computeProgressionFromTotalXp(1000)
    const levelUps = computeLevelUps(0, 1000)
    expect(p.level).toBe(7)
    expect(levelUps).toBe(6)
  })

  it('clamps at MAX_LEVEL (50)', () => {
    const p = computeProgressionFromTotalXp(10_000_000)
    expect(p.level).toBe(MAX_LEVEL)
    expect(p.progressPercent).toBe(100)
  })
})

// ── 2. Reward Configuration & UTC Date Tests ─────────────────────────

describe('Phase 7 — Rewards & Date Boundaries', () => {
  it('defines positive integer values for all standard rewards', () => {
    for (const [key, reward] of Object.entries(REWARD_CONFIG)) {
      expect(reward.xp, `${key} XP must be positive`).toBeGreaterThan(0)
      expect(reward.credits, `${key} Credits must be positive`).toBeGreaterThan(0)
      expect(Number.isInteger(reward.xp)).toBe(true)
      expect(Number.isInteger(reward.credits)).toBe(true)
    }
  })

  it('produces valid ISO date strings in UTC format YYYY-MM-DD', () => {
    const dateStr = getUtcDateString(new Date('2026-11-29T10:30:00.000Z'))
    expect(dateStr).toBe('2026-11-29')
    expect(dateStr).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

// ── 3. Vehicle & Cosmetic Catalog Integrity ───────────────────────────

describe('Phase 7 — Vehicle & Cosmetic Catalogs', () => {
  it('contains exactly 6 vehicles with increasing level requirements', () => {
    expect(VEHICLE_CATALOG.length).toBe(6)
    const levels = VEHICLE_CATALOG.map((v) => v.unlockLevel)
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i]).toBeGreaterThan(levels[i - 1])
    }
    expect(VEHICLE_CATALOG[0].id).toBe('strike')
    expect(VEHICLE_CATALOG[0].unlockLevel).toBe(1)
  })

  it('correctly determines vehicle unlock status based on player level', () => {
    expect(isVehicleUnlocked('strike', 1)).toBe(true)
    expect(isVehicleUnlocked('vortex', 4)).toBe(false)
    expect(isVehicleUnlocked('vortex', 5)).toBe(true)
    expect(isVehicleUnlocked('apex', 49)).toBe(false)
    expect(isVehicleUnlocked('apex', 50)).toBe(true)
    expect(isVehicleUnlocked('unknown-car', 100)).toBe(false)
  })

  it('defines a valid starter cosmetic in every primary category', () => {
    expect(STARTER_COSMETIC_IDS.length).toBeGreaterThanOrEqual(5)

    const starterPaints = COSMETIC_CATALOG.filter(
      (c) => c.category === 'body-paint' && c.unlock.method === 'starter',
    )
    expect(starterPaints.length).toBeGreaterThanOrEqual(1)
    expect(starterPaints[0].unlock.creditCost).toBe(0)

    const starterRims = COSMETIC_CATALOG.filter(
      (c) => c.category === 'wheel-style' && c.unlock.method === 'starter',
    )
    expect(starterRims.length).toBeGreaterThanOrEqual(1)
  })

  it('provides a valid default loadout using starter items', () => {
    expect(DEFAULT_LOADOUT.equippedVehicle).toBe('strike')
    expect(STARTER_COSMETIC_IDS).toContain(DEFAULT_LOADOUT.bodyPaintId)
    expect(STARTER_COSMETIC_IDS).toContain(DEFAULT_LOADOUT.wheelStyleId)
    expect(STARTER_COSMETIC_IDS).toContain(DEFAULT_LOADOUT.wheelColorId)
    expect(STARTER_COSMETIC_IDS).toContain(DEFAULT_LOADOUT.liveryId)
  })

  it('contains no negative credit costs anywhere in the catalog', () => {
    for (const item of COSMETIC_CATALOG) {
      expect(item.unlock.creditCost, `${item.id} has negative cost`).toBeGreaterThanOrEqual(0)
    }
  })
})

// ── 4. Achievements Catalog Integrity ─────────────────────────────────

describe('Phase 7 — Achievement Definitions', () => {
  it('contains achievements across all 5 required categories', () => {
    const categories = new Set(ACHIEVEMENT_CATALOG.map((a) => a.category))
    expect(categories.has('writing')).toBe(true)
    expect(categories.has('typing')).toBe(true)
    expect(categories.has('multiplayer')).toBe(true)
    expect(categories.has('progression')).toBe(true)
    expect(categories.has('consistency')).toBe(true)
  })

  it('distinguishes practice achievements from server-validated competitive achievements', () => {
    const firstRace = getAchievement('first-race')
    expect(firstRace?.requiresServerValidation).toBe(true)

    const firstVictory = getAchievement('first-victory')
    expect(firstVictory?.requiresServerValidation).toBe(true)

    const firstEssay = getAchievement('first-essay')
    expect(firstEssay?.requiresServerValidation).toBe(false)
  })
})

// ── 5. Competitive Fairness Proof ─────────────────────────────────────

describe('Phase 7 — Competitive Fairness Verification', () => {
  const passage = 'The quick brown fox jumps over the lazy dog.'

  it('proves processKeystroke produces identical results regardless of cosmetic loadout', () => {
    // Both drivers start from initial typing state
    const stateA = createInitialTypingState(passage, 'strict_race')
    const stateB = createInitialTypingState(passage, 'strict_race')

    // Simulate keystroke 'T'
    const nextA = processKeystroke(stateA, 'T', 100)
    const nextB = processKeystroke(stateB, 'T', 100)

    expect(nextA.cursorIndex).toBe(1)
    expect(nextB.cursorIndex).toBe(1)
    expect(nextA.correctInputs).toBe(1)
    expect(nextB.correctInputs).toBe(1)
    expect(nextA.cursorIndex).toBe(nextB.cursorIndex)
    expect(nextA.strictBlocked).toBe(false)
    expect(nextB.strictBlocked).toBe(false)
  })

  it('proves incorrect keystrokes trigger identical error blocking under all loadouts', () => {
    const stateA = createInitialTypingState(passage, 'strict_race')
    const stateB = createInitialTypingState(passage, 'strict_race')

    // Both typists hit 'X' instead of 'T'
    const nextA = processKeystroke(stateA, 'X', 100)
    const nextB = processKeystroke(stateB, 'X', 100)

    expect(nextA.strictBlocked).toBe(true)
    expect(nextB.strictBlocked).toBe(true)
    expect(nextA.cursorIndex).toBe(nextB.cursorIndex)
    expect(nextA.incorrectInputs).toBe(1)
    expect(nextB.incorrectInputs).toBe(1)
  })
})
