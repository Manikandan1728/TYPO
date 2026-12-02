import { type IDatabaseStore } from '../../../db/databaseStore.js'
import {
  type FinalRaceResult,
  type PlayerFinishResult,
} from '../races/race.types.js'
import {
  ensurePlayerProgression,
  grantReward,
  recordPracticeDay,
  recordDailyGoalCompletion,
  checkMultiplayerAchievements,
} from '../../garage/progressionService.js'
import { updateRatingsForRace } from '../../competitive/competitiveService.js'

export type IntegrityClassification = 'SERVER_VALIDATED' | 'UNVERIFIED_CLIENT' | 'FLAGGED' | 'INVALIDATED'

export interface IntegrityCheckResult {
  status: IntegrityClassification
  flags: string[]
}

export class CompetitiveIntegrityService {
  /**
   * Conservative anti-cheat validation:
   * Rejects physically impossible human feats (>350 WPM), negative elapsed times,
   * impossible keystroke rates, or invalid input character ratios.
   */
  static evaluateRacerIntegrity(
    player: PlayerFinishResult,
    passageLength: number,
  ): IntegrityCheckResult {
    const flags: string[] = []

    // 1. Physical WPM upper bound: >350 WPM is physically implausible for human typing
    if (player.correctWpm > 350 || player.grossWpm > 350 || player.netWpm > 350) {
      flags.push('IMPOSSIBLE_WPM_THRESHOLD_EXCEEDED')
    }

    // 2. Implausible completion time
    if (player.finishTimeMs < 1000 && passageLength > 30) {
      flags.push('IMPOSSIBLY_SHORT_FINISH_DURATION')
    }

    // 3. Inputs vs Characters discrepancy
    if (!player.isDNF && player.correctInputs < passageLength) {
      flags.push('INSUFFICIENT_CORRECT_INPUTS_FOR_COMPLETION')
    }

    // 4. Extreme burst keystroke density
    if (player.finishTimeMs > 0) {
      const inputsPerSec = (player.totalInputs / (player.finishTimeMs / 1000))
      if (inputsPerSec > 45) { // > 45 keypresses per second
        flags.push('SUPERHUMAN_KEYSTROKE_BURST_RATE')
      }
    }

    if (flags.length > 0) {
      return {
        status: 'FLAGGED',
        flags,
      }
    }

    return {
      status: 'SERVER_VALIDATED',
      flags: [],
    }
  }
}

export interface PersistenceResult {
  success: boolean
  persistedRaceId?: string
  status: 'SAVED' | 'RETRYING' | 'FAILED'
  error?: string
  retryCount: number
}

export class RacePersistenceService {
  private static MAX_RETRIES = 3
  private static INITIAL_BACKOFF_MS = 200

  constructor(private db: IDatabaseStore) {}

  /**
   * Persists authoritative final race standings with exponential backoff and idempotency.
   */
  async persistRace(
    finalResult: FinalRaceResult,
    raceType: 'PRIVATE_ROOM' | 'MATCHMADE' = 'PRIVATE_ROOM',
  ): Promise<PersistenceResult> {
    let attempts = 0
    let lastError: unknown = null

    // Evaluate competitive integrity for all participants
    const evaluatedParticipants = finalResult.standings.map((standing) => {
      const integrity = CompetitiveIntegrityService.evaluateRacerIntegrity(
        standing,
        finalResult.passage.characterCount,
      )

      return {
        userId: standing.userId,
        username: standing.username,
        displayName: standing.displayName,
        avatar: 'avatar-cyber-lime',
        vehicleId: standing.vehicleId,
        rank: standing.rank,
        finishTimeMs: standing.finishTimeMs,
        grossWpm: standing.grossWpm,
        correctWpm: standing.correctWpm,
        netWpm: standing.netWpm,
        accuracy: standing.accuracy,
        totalInputs: standing.totalInputs,
        correctInputs: standing.correctInputs,
        incorrectInputs: standing.incorrectInputs,
        corrections: standing.corrections,
        isDNF: standing.isDNF,
        disqualifiedReason: null,
        integrityStatus: integrity.status,
        cheatFlags: integrity.flags,
      }
    })

    const raceData = {
      id: finalResult.raceId,
      roomId: finalResult.roomId,
      raceType,
      passageId: finalResult.passage.id,
      passageTitle: finalResult.passage.title,
      passageAuthor: finalResult.passage.author,
      passageLength: finalResult.passage.lengthCategory,
      passageWordCount: finalResult.passage.wordCount,
      passageText: finalResult.passage.text,
      totalParticipants: finalResult.standings.length,
      finishedCount: finalResult.standings.filter((s) => !s.isDNF).length,
      durationMs: finalResult.durationMs,
      startedAt: new Date(finalResult.completedAt - finalResult.durationMs),
      persistenceStatus: 'SAVING' as const,
      persistenceError: null,
      retryCount: 0,
    }

    while (attempts < RacePersistenceService.MAX_RETRIES) {
      try {
        attempts++
        const result = await this.db.saveMultiplayerRaceResult(raceData, evaluatedParticipants)
        await this.db.updateMultiplayerRacePersistenceStatus(
          finalResult.raceId,
          'SAVED',
          null,
          attempts - 1,
        )

        const flaggedUserIds = new Set(
          evaluatedParticipants
            .filter((p) => p.integrityStatus === 'FLAGGED' || p.integrityStatus === 'INVALIDATED')
            .map((p) => p.userId),
        )

        // Phase 7: Award multiplayer rewards and check achievements for legitimate participants
        for (const standing of finalResult.standings) {
          try {
            const uid = standing.userId
            await ensurePlayerProgression(uid)
            if (!standing.isDNF && !flaggedUserIds.has(uid)) {
              // Base race completion reward
              await grantReward(uid, 'MULTIPLAYER_RACE_COMPLETE', `${finalResult.raceId}-${uid}`)
              await recordPracticeDay(uid)
              await recordDailyGoalCompletion(uid, 'daily-race')

              // Victory bonus
              if (standing.rank === 1) {
                await grantReward(uid, 'MULTIPLAYER_RACE_VICTORY', `${finalResult.raceId}-${uid}-victory`)
              }

              // Check multiplayer achievements
              const userRaces = await this.db.getMultiplayerRaceHistory(uid, { limit: 50, offset: 0 })
              const totalCompleted = userRaces.items.filter((item) => !item.participant.isDNF).length
              const totalVictories = userRaces.items.filter((item) => item.participant.rank === 1 && !item.participant.isDNF).length
              await checkMultiplayerAchievements(uid, standing.rank === 1, totalCompleted, totalVictories)
            }
          } catch (rewardErr) {
            console.warn(`[RacePersistence] Error granting rewards to participant ${standing.userId}:`, rewardErr)
          }
        }

        // Phase 8: Authoritative competitive rating update (exclude flagged cheaters)
        try {
          const ratingParticipants = finalResult.standings
            .filter((s) => !flaggedUserIds.has(s.userId))
            .map((s) => ({
              userId: s.userId,
              rank: s.rank,
              isDNF: s.isDNF,
              netWpm: s.netWpm,
              accuracy: s.accuracy,
            }))
          if (ratingParticipants.length >= 2) {
            await updateRatingsForRace(finalResult.raceId, ratingParticipants)
          }
        } catch (ratingErr) {
          console.warn(`[RacePersistence] Error updating ratings for race ${finalResult.raceId}:`, ratingErr)
        }

        return {
          success: true,
          persistedRaceId: result.race.id,
          status: 'SAVED',
          retryCount: attempts - 1,
        }
      } catch (err) {
        lastError = err
        const errMessage = err instanceof Error ? err.message : String(err)
        console.warn(
          `[RacePersistenceService] Attempt ${attempts}/${RacePersistenceService.MAX_RETRIES} failed for race ${finalResult.raceId}:`,
          errMessage,
        )

        if (attempts < RacePersistenceService.MAX_RETRIES) {
          const backoff = RacePersistenceService.INITIAL_BACKOFF_MS * Math.pow(2, attempts - 1)
          await new Promise((resolve) => setTimeout(resolve, backoff))
        }
      }
    }

    const failureReason = lastError instanceof Error ? lastError.message : 'Maximum retries exhausted'
    try {
      await this.db.updateMultiplayerRacePersistenceStatus(
        finalResult.raceId,
        'FAILED',
        failureReason,
        attempts,
      )
    } catch {
      // Ignore fallback status update errors
    }

    return {
      success: false,
      status: 'FAILED',
      error: failureReason,
      retryCount: attempts,
    }
  }
}
