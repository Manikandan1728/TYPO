/**
 * Backend Postgres & Progression Integration Test — Phase 7
 *
 * Verifies against Prisma / Neon PostgreSQL:
 * 1. Progression record creation on ensurePlayerProgression.
 * 2. Idempotent reward grants preventing duplicate XP/credits.
 * 3. Credit deduction and ownership persistence on purchase.
 * 4. Insufficient credits rejection.
 * 5. Level requirement enforcement for cosmetics and vehicles.
 * 6. Loadout persistence and equipped vehicle changes.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { prisma } from '../src/db/prisma.js'
import {
  ensurePlayerProgression,
  getProgression,
  grantReward,
  recordPracticeDay,
  recordDailyGoalCompletion,
} from '../src/modules/garage/progressionService.js'
import {
  purchaseCosmetic,
  saveLoadout,
  getPlayerInventory,
} from '../src/modules/garage/inventoryService.js'

describe('Phase 7 — Real Database Progression & Inventory Integration', () => {
  const testUserId = `test-user-p7-${Date.now()}`
  const testEmail = `p7_${Date.now()}@wordpace.test`

  beforeAll(async () => {
    // Create test user in DB
    await prisma.user.create({
      data: {
        id: testUserId,
        email: testEmail,
        passwordHash: 'dummy-hash-for-integration-tests',
      },
    })
  })

  afterAll(async () => {
    // Cleanup test user (cascades progression, loadout, cosmetics)
    try {
      await prisma.user.delete({ where: { id: testUserId } })
    } catch {
      // Ignore cleanup error if already removed
    }
  })

  it('initializes default progression, loadout, and starter cosmetics', async () => {
    await ensurePlayerProgression(testUserId)

    const prog = await getProgression(testUserId)
    expect(prog.level).toBe(1)
    expect(prog.totalXp).toBe(0)
    expect(prog.credits).toBe(0)

    const inv = await getPlayerInventory(testUserId, prog.level)
    expect(inv.loadout.equippedVehicle).toBe('strike')
    expect(inv.ownedCosmeticIds).toContain('paint-midnight-black')
    expect(inv.ownedCosmeticIds).toContain('wheel-five-spoke')
  })

  it('grants XP and credits with strict idempotency (duplicate activity rejected)', async () => {
    const activityId = `sess-1234-${Date.now()}`

    // 1st grant: should succeed
    const grant1 = await grantReward(testUserId, 'SOLO_TYPING_SESSION', activityId)
    expect(grant1).not.toBeNull()
    expect(grant1?.xpGranted).toBe(20)
    expect(grant1?.creditsGranted).toBe(10)
    expect(grant1?.newProgression.totalXp).toBe(20)
    expect(grant1?.newProgression.credits).toBe(10)

    // 2nd grant with same activityId: must be rejected (returns null)
    const grant2 = await grantReward(testUserId, 'SOLO_TYPING_SESSION', activityId)
    expect(grant2).toBeNull()

    // Database check: totalXp must still be 20, credits still 10
    const prog = await getProgression(testUserId)
    expect(prog.totalXp).toBe(20)
    expect(prog.credits).toBe(10)
  })

  it('rejects cosmetic purchase when credits are insufficient', async () => {
    // Current credits = 10, Gold Chrome costs 200
    const res = await purchaseCosmetic(testUserId, 'paint-gold-chrome', 1)
    expect(res.success).toBe(false)
    if (!res.success) {
      expect(res.error).toBe('INSUFFICIENT_CREDITS')
    }
  })

  it('enforces level requirements for locked cosmetics', async () => {
    // Award enough credits first
    await grantReward(testUserId, 'ADMIN_GRANT', `grant-boost-${Date.now()}`, {
      xp: 0,
      credits: 1000,
    })

    // Nebula Purple requires Level 20. Player is Level 1.
    const res = await purchaseCosmetic(testUserId, 'paint-nebula-purple', 1)
    expect(res.success).toBe(false)
    if (!res.success) {
      expect(res.error).toBe('INSUFFICIENT_LEVEL')
    }
  })

  it('executes atomic purchase and deducts credit balance', async () => {
    // Arctic White costs 50 credits, player has > 1000 credits
    const progBefore = await getProgression(testUserId)
    const res = await purchaseCosmetic(testUserId, 'paint-arctic-white', progBefore.level)

    expect(res.success).toBe(true)
    if (res.success) {
      expect(res.cosmeticId).toBe('paint-arctic-white')
      expect(res.creditsSpent).toBe(50)
      expect(res.newCreditBalance).toBe(progBefore.credits - 50)
    }

    // Attempting to buy again must return ALREADY_OWNED
    const dupRes = await purchaseCosmetic(testUserId, 'paint-arctic-white', progBefore.level)
    expect(dupRes.success).toBe(false)
    if (!dupRes.success) {
      expect(dupRes.error).toBe('ALREADY_OWNED')
    }
  })

  it('saves and equips owned cosmetics into loadout', async () => {
    const saveRes = await saveLoadout(
      testUserId,
      {
        bodyPaintId: 'paint-arctic-white',
        equippedVehicle: 'strike',
      },
      1,
    )

    expect(saveRes.success).toBe(true)

    const inv = await getPlayerInventory(testUserId, 1)
    expect(inv.loadout.bodyPaintId).toBe('paint-arctic-white')
  })

  it('rejects equipping a locked vehicle', async () => {
    // APEX requires Level 50. Player is Level 1.
    const saveRes = await saveLoadout(testUserId, { equippedVehicle: 'apex' }, 1)
    expect(saveRes.success).toBe(false)
    expect(saveRes.error).toBe('VEHICLE_LOCKED')
  })
})
