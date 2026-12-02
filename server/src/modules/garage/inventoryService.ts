/**
 * Cosmetic Inventory & Purchase Service — Phase 7
 *
 * Server-authoritative service for cosmetic purchases, inventory management,
 * and loadout persistence. All validations occur server-side.
 *
 * Security guarantees:
 * - Only the authenticated user can modify their own inventory.
 * - Purchases are atomic: credit deduction and ownership grant are in one transaction.
 * - Duplicate purchases are prevented by unique constraint.
 * - Concurrent purchases cannot cause negative credit balances.
 * - Item unlock requirements (level, achievement) are verified server-side.
 */

import { prisma } from '../../db/prisma.js'
import {
  DEFAULT_LOADOUT,
  STARTER_COSMETIC_IDS,
  getCosmetic,
} from '../../data/cosmeticCatalog.js'
import { VEHICLE_CATALOG, getVehicle, isVehicleUnlocked } from '../../data/vehicleCatalog.js'
import {
  checkCosmeticAchievements,
} from './progressionService.js'

function db() {
  return prisma
}

// ── Types ─────────────────────────────────────────────────────────────

export type PurchaseError =
  | 'ITEM_NOT_FOUND'
  | 'ITEM_NOT_AVAILABLE'
  | 'INSUFFICIENT_LEVEL'
  | 'ACHIEVEMENT_REQUIRED'
  | 'ALREADY_OWNED'
  | 'INSUFFICIENT_CREDITS'
  | 'TRANSACTION_FAILED'

export interface PurchaseResult {
  success: true
  cosmeticId: string
  creditsSpent: number
  newCreditBalance: number
  achievementsUnlocked: string[]
}

export interface PurchaseFailure {
  success: false
  error: PurchaseError
  message: string
}

export interface PlayerInventory {
  ownedCosmeticIds: string[]
  loadout: typeof DEFAULT_LOADOUT
  unlockedVehicleIds: string[]
}

// ── Inventory Queries ─────────────────────────────────────────────────

export async function getPlayerInventory(userId: string, playerLevel: number): Promise<PlayerInventory> {
  const [ownedCosmetics, loadout] = await Promise.all([
    db().playerCosmeticOwnership.findMany({
      where: { userId },
      select: { cosmeticId: true },
    }),
    db().playerLoadout.findUnique({ where: { userId } }),
  ])

  const unlockedVehicleIds = VEHICLE_CATALOG.filter((v) => isVehicleUnlocked(v.id, playerLevel)).map((v) => v.id)

  return {
    ownedCosmeticIds: ownedCosmetics.map((c) => c.cosmeticId),
    loadout: loadout
      ? {
          equippedVehicle: loadout.equippedVehicle,
          bodyPaintId: loadout.bodyPaintId,
          wheelStyleId: loadout.wheelStyleId,
          wheelColorId: loadout.wheelColorId,
          liveryId: loadout.liveryId,
          underglow: loadout.underglow,
          exhaustEffectId: loadout.exhaustEffectId,
          boostTrailId: loadout.boostTrailId,
          smokeColorId: loadout.smokeColorId,
        }
      : { ...DEFAULT_LOADOUT },
    unlockedVehicleIds,
  }
}

// ── Cosmetic Purchase ─────────────────────────────────────────────────

/**
 * Purchase a cosmetic item using virtual credits.
 * Atomic: credit deduction and ownership grant in a single Prisma transaction.
 */
export async function purchaseCosmetic(
  userId: string,
  cosmeticId: string,
  playerLevel: number,
): Promise<PurchaseResult | PurchaseFailure> {
  const cosmetic = getCosmetic(cosmeticId)

  // 1. Item existence
  if (!cosmetic) {
    return { success: false, error: 'ITEM_NOT_FOUND', message: `Cosmetic '${cosmeticId}' does not exist.` }
  }

  // 2. Starter items are automatically owned — not purchasable
  if (STARTER_COSMETIC_IDS.includes(cosmeticId)) {
    return { success: false, error: 'ALREADY_OWNED', message: 'Starter items are already owned.' }
  }

  // 3. Level requirement
  if (cosmetic.unlock.method === 'level' && cosmetic.unlock.level !== undefined) {
    if (playerLevel < cosmetic.unlock.level) {
      return {
        success: false,
        error: 'INSUFFICIENT_LEVEL',
        message: `Requires Level ${cosmetic.unlock.level}. You are Level ${playerLevel}.`,
      }
    }
  }

  // 4. Achievement requirement
  if (cosmetic.unlock.method === 'achievement' && cosmetic.unlock.achievementId) {
    const hasAchievement = await db().playerAchievementUnlock.findUnique({
      where: {
        userId_achievementId: { userId, achievementId: cosmetic.unlock.achievementId },
      },
    })
    if (!hasAchievement) {
      return {
        success: false,
        error: 'ACHIEVEMENT_REQUIRED',
        message: `Requires achievement: ${cosmetic.unlock.achievementId}`,
      }
    }
  }

  // 5. Already owned check (outside transaction for fast-path)
  const existing = await db().playerCosmeticOwnership.findUnique({
    where: { userId_cosmeticId: { userId, cosmeticId } },
  })
  if (existing) {
    return { success: false, error: 'ALREADY_OWNED', message: 'You already own this item.' }
  }

  // 6. Atomic purchase transaction
  try {
    const result = await db().$transaction(async (tx) => {
      // Atomic conditional debit prevents TOCTOU race conditions driving credits negative
      const debit = await tx.playerProgression.updateMany({
        where: {
          userId,
          credits: { gte: cosmetic.unlock.creditCost },
        },
        data: { credits: { decrement: cosmetic.unlock.creditCost } },
      })

      if (debit.count === 0) {
        throw Object.assign(new Error('INSUFFICIENT_CREDITS'), { code: 'INSUFFICIENT_CREDITS' })
      }

      const updated = await tx.playerProgression.findUniqueOrThrow({ where: { userId } })

      // Grant ownership
      await tx.playerCosmeticOwnership.create({
        data: { userId, cosmeticId, source: 'purchase' },
      })

      return updated.credits
    })

    // Check cosmetic achievements (best-effort, outside transaction)
    const totalOwned = await db().playerCosmeticOwnership.count({ where: { userId } })
    const achievementsUnlocked = await checkCosmeticAchievements(userId, totalOwned, 0)

    return {
      success: true,
      cosmeticId,
      creditsSpent: cosmetic.unlock.creditCost,
      newCreditBalance: result,
      achievementsUnlocked,
    }
  } catch (err: unknown) {
    if (err instanceof Error) {
      if ((err as NodeJS.ErrnoException).code === 'INSUFFICIENT_CREDITS') {
        return {
          success: false,
          error: 'INSUFFICIENT_CREDITS',
          message: `Not enough credits. Need ${cosmetic.unlock.creditCost}.`,
        }
      }
      // Duplicate create (concurrent purchase race)
      if (err.message.includes('Unique constraint')) {
        return { success: false, error: 'ALREADY_OWNED', message: 'You already own this item.' }
      }
    }
    return { success: false, error: 'TRANSACTION_FAILED', message: 'Purchase failed. Please try again.' }
  }
}

// ── Loadout Management ────────────────────────────────────────────────

export type LoadoutField =
  | 'equippedVehicle'
  | 'bodyPaintId'
  | 'wheelStyleId'
  | 'wheelColorId'
  | 'liveryId'
  | 'underglow'
  | 'exhaustEffectId'
  | 'boostTrailId'
  | 'smokeColorId'

export type LoadoutUpdate = Partial<Record<LoadoutField, string | null>>

export type SaveLoadoutError =
  | 'VEHICLE_LOCKED'
  | 'COSMETIC_NOT_OWNED'
  | 'INVALID_ITEM'
  | 'SAVE_FAILED'

export interface SaveLoadoutResult {
  success: boolean
  error?: SaveLoadoutError
  message?: string
}

/**
 * Save updated loadout, verifying all items are owned.
 * Cosmetic items must be in the player's inventory.
 * Vehicle must be unlocked by player level.
 */
export async function saveLoadout(
  userId: string,
  update: LoadoutUpdate,
  playerLevel: number,
): Promise<SaveLoadoutResult> {
  // Validate vehicle unlock
  if (update.equippedVehicle) {
    if (!isVehicleUnlocked(update.equippedVehicle, playerLevel)) {
      const v = getVehicle(update.equippedVehicle)
      return {
        success: false,
        error: 'VEHICLE_LOCKED',
        message: `${v?.name ?? update.equippedVehicle} requires Level ${v?.unlockLevel ?? '?'}.`,
      }
    }
  }

  // Collect cosmetic field values to validate
  const cosmeticFields: Array<[LoadoutField, string | null | undefined]> = [
    ['bodyPaintId', update.bodyPaintId],
    ['wheelStyleId', update.wheelStyleId],
    ['wheelColorId', update.wheelColorId],
    ['liveryId', update.liveryId],
    ['underglow', update.underglow],
    ['exhaustEffectId', update.exhaustEffectId],
    ['boostTrailId', update.boostTrailId],
    ['smokeColorId', update.smokeColorId],
  ]

  for (const [, value] of cosmeticFields) {
    if (!value) continue // null = disabled is always valid

    // Verify item exists in catalog
    const cosmetic = getCosmetic(value)
    if (!cosmetic) {
      return { success: false, error: 'INVALID_ITEM', message: `Unknown cosmetic: ${value}` }
    }

    // Starter items are always valid
    if (STARTER_COSMETIC_IDS.includes(value)) continue

    // Verify ownership
    const owned = await db().playerCosmeticOwnership.findUnique({
      where: { userId_cosmeticId: { userId, cosmeticId: value } },
    })
    if (!owned) {
      return {
        success: false,
        error: 'COSMETIC_NOT_OWNED',
        message: `You do not own: ${cosmetic.name}`,
      }
    }
  }

  try {
    const cleanUpdate: Record<string, string | null> = {}
    if (update.equippedVehicle) cleanUpdate.equippedVehicle = update.equippedVehicle
    if (update.bodyPaintId) cleanUpdate.bodyPaintId = update.bodyPaintId
    if (update.wheelStyleId) cleanUpdate.wheelStyleId = update.wheelStyleId
    if (update.wheelColorId) cleanUpdate.wheelColorId = update.wheelColorId
    if (update.liveryId) cleanUpdate.liveryId = update.liveryId
    if (update.underglow !== undefined) cleanUpdate.underglow = update.underglow
    if (update.exhaustEffectId !== undefined) cleanUpdate.exhaustEffectId = update.exhaustEffectId
    if (update.boostTrailId !== undefined) cleanUpdate.boostTrailId = update.boostTrailId
    if (update.smokeColorId !== undefined) cleanUpdate.smokeColorId = update.smokeColorId

    await db().playerLoadout.upsert({
      where: { userId },
      update: { ...cleanUpdate, updatedAt: new Date() },
      create: {
        userId,
        equippedVehicle: update.equippedVehicle ?? DEFAULT_LOADOUT.equippedVehicle,
        bodyPaintId: update.bodyPaintId ?? DEFAULT_LOADOUT.bodyPaintId,
        wheelStyleId: update.wheelStyleId ?? DEFAULT_LOADOUT.wheelStyleId,
        wheelColorId: update.wheelColorId ?? DEFAULT_LOADOUT.wheelColorId,
        liveryId: update.liveryId ?? DEFAULT_LOADOUT.liveryId,
        underglow: update.underglow ?? DEFAULT_LOADOUT.underglow,
        exhaustEffectId: update.exhaustEffectId ?? DEFAULT_LOADOUT.exhaustEffectId,
        boostTrailId: update.boostTrailId ?? DEFAULT_LOADOUT.boostTrailId,
        smokeColorId: update.smokeColorId ?? DEFAULT_LOADOUT.smokeColorId,
      },
    })
    return { success: true }
  } catch {
    return { success: false, error: 'SAVE_FAILED', message: 'Failed to save loadout. Please retry.' }
  }
}

// ── Multiplayer Loadout Resolver ──────────────────────────────────────

/**
 * Resolve a player's cosmetic identifiers for race snapshot inclusion.
 * Returns safe, catalog-validated identifiers only.
 * Falls back to default loadout fields for any unknown or unowned items.
 */
export async function resolveRaceLoadout(
  userId: string,
  playerLevel: number,
): Promise<typeof DEFAULT_LOADOUT> {
  const loadout = await db().playerLoadout.findUnique({ where: { userId } })
  if (!loadout) return { ...DEFAULT_LOADOUT }

  const ownedIds = new Set(
    (await db().playerCosmeticOwnership.findMany({ where: { userId }, select: { cosmeticId: true } })).map(
      (c) => c.cosmeticId,
    ),
  )

  function safeCosmetic(id: string | null, fallback: string): string {
    if (!id) return fallback
    const exists = getCosmetic(id)
    if (!exists) return fallback
    if (STARTER_COSMETIC_IDS.includes(id)) return id
    return ownedIds.has(id) ? id : fallback
  }

  function safeNullable(id: string | null): string | null {
    if (!id) return null
    const exists = getCosmetic(id)
    if (!exists) return null
    if (STARTER_COSMETIC_IDS.includes(id)) return id
    return ownedIds.has(id) ? id : null
  }

  const safeVehicle =
    isVehicleUnlocked(loadout.equippedVehicle, playerLevel) && getVehicle(loadout.equippedVehicle)
      ? loadout.equippedVehicle
      : DEFAULT_LOADOUT.equippedVehicle

  return {
    equippedVehicle: safeVehicle,
    bodyPaintId: safeCosmetic(loadout.bodyPaintId, DEFAULT_LOADOUT.bodyPaintId),
    wheelStyleId: safeCosmetic(loadout.wheelStyleId, DEFAULT_LOADOUT.wheelStyleId),
    wheelColorId: safeCosmetic(loadout.wheelColorId, DEFAULT_LOADOUT.wheelColorId),
    liveryId: safeCosmetic(loadout.liveryId, DEFAULT_LOADOUT.liveryId),
    underglow: safeNullable(loadout.underglow),
    exhaustEffectId: safeNullable(loadout.exhaustEffectId),
    boostTrailId: safeNullable(loadout.boostTrailId),
    smokeColorId: safeNullable(loadout.smokeColorId),
  }
}
