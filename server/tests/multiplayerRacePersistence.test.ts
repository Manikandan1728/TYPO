import { describe, it, expect, beforeEach } from 'vitest'
import { InMemoryDatabaseStore } from '../src/db/databaseStore.js'
import {
  RacePersistenceService,
  CompetitiveIntegrityService,
} from '../src/modules/multiplayer/services/racePersistenceService.js'
import type { FinalRaceResult } from '../src/modules/multiplayer/races/race.types.js'

describe('Multiplayer Race Persistence & Competitive Integrity Suite', () => {
  let db: InMemoryDatabaseStore
  let persistenceService: RacePersistenceService

  beforeEach(() => {
    db = new InMemoryDatabaseStore()
    persistenceService = new RacePersistenceService(db)
  })

  it('1. correctly classifies human vs superhuman typing integrity', () => {
    const normalPlayer = {
      userId: 'user-normal',
      username: 'speedster',
      displayName: 'Speedster',
      vehicleId: 'apex-gt' as const,
      rank: 1,
      finishTimeMs: 15200,
      grossWpm: 95,
      correctWpm: 92,
      netWpm: 90,
      accuracy: 98,
      totalInputs: 150,
      correctInputs: 145,
      incorrectInputs: 5,
      corrections: 5,
      isDNF: false,
    }

    const check = CompetitiveIntegrityService.evaluateRacerIntegrity(normalPlayer, 140)
    expect(check.status).toBe('SERVER_VALIDATED')
    expect(check.flags).toHaveLength(0)

    const cheatedPlayer = {
      ...normalPlayer,
      userId: 'user-cheater',
      correctWpm: 420, // Impossible > 350 WPM
    }

    const cheaterCheck = CompetitiveIntegrityService.evaluateRacerIntegrity(cheatedPlayer, 140)
    expect(cheaterCheck.status).toBe('FLAGGED')
    expect(cheaterCheck.flags).toContain('IMPOSSIBLE_WPM_THRESHOLD_EXCEEDED')
  })

  it('2. persists race result atomically and updates personal records for verified racers', async () => {
    const testResult: FinalRaceResult = {
      raceId: 'race-uuid-101',
      roomId: 'room-uuid-1',
      completedAt: Date.now(),
      durationMs: 12000,
      passage: {
        id: 'passage-1',
        title: 'Cyber Circuit',
        author: 'Wordpace Grand Prix',
        genre: 'technology',
        lengthCategory: 'short',
        characterCount: 100,
        wordCount: 20,
        version: 1,
        text: 'The quick brown fox jumps over the lazy dog and enters the midnight cyber racing circuit with speed.',
      },
      standings: [
        {
          userId: 'user-1',
          username: 'player_one',
          displayName: 'Player One',
          vehicleId: 'apex-gt',
          rank: 1,
          finishTimeMs: 12000,
          grossWpm: 100,
          correctWpm: 100,
          netWpm: 100,
          accuracy: 100,
          totalInputs: 100,
          correctInputs: 100,
          incorrectInputs: 0,
          corrections: 0,
          isDNF: false,
        },
        {
          userId: 'user-2',
          username: 'player_two',
          displayName: 'Player Two',
          vehicleId: 'phantom-r',
          rank: 2,
          finishTimeMs: 14000,
          grossWpm: 80,
          correctWpm: 80,
          netWpm: 80,
          accuracy: 96,
          totalInputs: 105,
          correctInputs: 100,
          incorrectInputs: 5,
          corrections: 5,
          isDNF: false,
        },
      ],
    }

    const persistRes = await persistenceService.persistRace(testResult, 'PRIVATE_ROOM')
    expect(persistRes.success).toBe(true)
    expect(persistRes.status).toBe('SAVED')

    // Verify detail retrieval
    const detail = await db.getMultiplayerRaceDetail('race-uuid-101')
    expect(detail).not.toBeNull()
    expect(detail?.race.passageTitle).toBe('Cyber Circuit')
    expect(detail?.participants).toHaveLength(2)
    expect(detail?.participants[0].rank).toBe(1)
    expect(detail?.participants[0].integrityStatus).toBe('SERVER_VALIDATED')

    // Verify user history
    const history = await db.getMultiplayerRaceHistory('user-1')
    expect(history.total).toBe(1)
    expect(history.items[0].participant.correctWpm).toBe(100)

    // Verify personal record eligibility
    const prs = await db.getPersonalRecords('user-1')
    const speedPr = prs.find((pr) => pr.compatibilityKey === 'multiplayer:short' && pr.metricType === 'correctWpm')
    expect(speedPr).toBeDefined()
    expect(speedPr?.metricValue).toBe(100)
  })

  it('3. ensures idempotency: duplicate persistence calls return identical record without duplicates', async () => {
    const testResult: FinalRaceResult = {
      raceId: 'race-uuid-idempotent',
      roomId: 'room-uuid-2',
      completedAt: Date.now(),
      durationMs: 10000,
      passage: {
        id: 'passage-2',
        title: 'Precision Lap',
        author: 'Author',
        genre: 'general',
        lengthCategory: 'short',
        characterCount: 50,
        wordCount: 10,
        version: 1,
        text: 'Precision lap execution guarantees victory on track.',
      },
      standings: [
        {
          userId: 'user-solo',
          username: 'driver1',
          displayName: 'Driver 1',
          vehicleId: 'apex-gt',
          rank: 1,
          finishTimeMs: 10000,
          grossWpm: 85,
          correctWpm: 85,
          netWpm: 85,
          accuracy: 100,
          totalInputs: 50,
          correctInputs: 50,
          incorrectInputs: 0,
          corrections: 0,
          isDNF: false,
        },
      ],
    }

    const first = await persistenceService.persistRace(testResult)
    const second = await persistenceService.persistRace(testResult)

    expect(first.success).toBe(true)
    expect(second.success).toBe(true)

    const history = await db.getMultiplayerRaceHistory('user-solo')
    expect(history.total).toBe(1) // Still exactly 1, no duplicate row
  })
})
