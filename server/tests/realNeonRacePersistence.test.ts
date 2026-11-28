import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import dotenv from 'dotenv'
dotenv.config({ path: '.env' })
import { PrismaDatabaseStore } from '../src/db/prismaDatabaseStore.js'
import { RacePersistenceService } from '../src/modules/multiplayer/services/racePersistenceService.js'
import { prisma } from '../src/db/prisma.js'
import type { FinalRaceResult } from '../src/modules/multiplayer/races/race.types.js'

describe('Real Neon PostgreSQL Multiplayer Race Persistence Suite', () => {
  let prismaStore: PrismaDatabaseStore
  let persistenceService: RacePersistenceService
  let testUserId: string
  const createdRaceIds: string[] = []

  beforeEach(async () => {
    prismaStore = new PrismaDatabaseStore()
    persistenceService = new RacePersistenceService(prismaStore)

    // Ensure a test user exists in Neon
    const email = `neon_racer_${Date.now()}@wordpace.dev`
    const userRes = await prismaStore.createUser({
      email,
      passwordHash: 'argon2id$mocked$hash',
      username: `racer_${Date.now().toString().slice(-6)}`,
      displayName: 'Neon Test Racer',
    })
    testUserId = userRes.user.id
  })

  afterAll(async () => {
    // Cleanup any created test races and user
    for (const rId of createdRaceIds) {
      try {
        await prisma.multiplayerRace.delete({ where: { id: rId } })
      } catch {}
    }
    if (testUserId) {
      try {
        await prisma.user.delete({ where: { id: testUserId } })
      } catch {}
    }
  })

  it('persists a complete multiplayer race to Neon PostgreSQL and reads it back via history', async () => {
    const raceId = `neon-race-${Date.now()}`
    createdRaceIds.push(raceId)

    const finalResult: FinalRaceResult = {
      raceId,
      roomId: 'neon-room-test',
      completedAt: Date.now(),
      durationMs: 15400,
      passage: {
        id: 'neon-psg-1',
        title: 'Neon Grand Prix Circuit',
        author: 'Speedway',
        genre: 'technology',
        lengthCategory: 'short',
        characterCount: 80,
        wordCount: 15,
        version: 1,
        text: 'Neon serverless postgresql guarantees ACID durability for competitive typing.',
      },
      standings: [
        {
          userId: testUserId,
          username: 'neon_racer',
          displayName: 'Neon Test Racer',
          vehicleId: 'apex-gt',
          rank: 1,
          finishTimeMs: 15400,
          grossWpm: 92,
          correctWpm: 90,
          netWpm: 88,
          accuracy: 98,
          totalInputs: 82,
          correctInputs: 80,
          incorrectInputs: 2,
          corrections: 2,
          isDNF: false,
        },
      ],
    }

    const persistRes = await persistenceService.persistRace(finalResult, 'PRIVATE_ROOM')
    expect(persistRes.success).toBe(true)
    expect(persistRes.status).toBe('SAVED')

    // Read detail from Neon
    const detail = await prismaStore.getMultiplayerRaceDetail(raceId)
    expect(detail).not.toBeNull()
    expect(detail?.race.id).toBe(raceId)
    expect(detail?.race.persistenceStatus).toBe('SAVED')
    expect(detail?.participants).toHaveLength(1)
    expect(detail?.participants[0].userId).toBe(testUserId)
    expect(detail?.participants[0].correctWpm).toBe(90)
    expect(detail?.participants[0].integrityStatus).toBe('SERVER_VALIDATED')

    // Read history from Neon
    const history = await prismaStore.getMultiplayerRaceHistory(testUserId)
    expect(history.total).toBeGreaterThanOrEqual(1)
    const item = history.items.find((i) => i.race.id === raceId)
    expect(item).toBeDefined()
    expect(item?.participant.correctWpm).toBe(90)
  }, 25000)
})
