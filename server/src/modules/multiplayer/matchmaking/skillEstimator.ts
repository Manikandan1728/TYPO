import type { IDatabaseStore } from '../../../db/databaseStore.js'

export interface SkillEstimate {
  estimatedWpm: number // Casual speed rating in words per minute
  confidence: number // 0.0 (no records, default neutral) to 1.0 (many verified records)
  sampleCount: number
}

export const DEFAULT_NEUTRAL_SKILL = 55 // Neutral median WPM for a new user

/**
 * Server-controlled Casual Skill Estimator.
 * Computes a robust skill estimate using historical records from the database.
 * Uses the median of recent verified correct WPM values to reject single-race outliers.
 */
export class SkillEstimator {
  constructor(private dbStore: IDatabaseStore) {}

  async estimateUserSkill(userId: string): Promise<SkillEstimate> {
    try {
      // Prioritize multiplayer verified race history if available
      const multiplayerHistory = await this.dbStore.getMultiplayerRaceHistory(userId, { limit: 15 })
      let validWpms: number[] = []

      if (multiplayerHistory && multiplayerHistory.items && multiplayerHistory.items.length > 0) {
        validWpms = multiplayerHistory.items
          .map((item) => item.participant)
          .filter((p) => !p.isDNF && p.integrityStatus === 'SERVER_VALIDATED' && p.correctWpm > 10 && p.correctWpm < 350)
          .map((p) => p.correctWpm)
      }

      // Fallback/augment with solo typing sessions if multiplayer history is sparse
      if (validWpms.length < 5) {
        const records = await this.dbStore.getTypingSessionsByUser(userId, { limit: 15 })
        if (records && records.items) {
          const soloWpms = records.items
            .map((s) => s.correctWpm)
            .filter((wpm) => typeof wpm === 'number' && wpm > 10 && wpm < 300)
          validWpms.push(...soloWpms)
        }
      }

      if (validWpms.length === 0) {
        return {
          estimatedWpm: DEFAULT_NEUTRAL_SKILL,
          confidence: 0.1,
          sampleCount: 0,
        }
      }

      // Sort to calculate median
      validWpms.sort((a, b) => a - b)
      const mid = Math.floor(validWpms.length / 2)
      const medianWpm = validWpms.length % 2 !== 0
        ? validWpms[mid]
        : Math.round((validWpms[mid - 1] + validWpms[mid]) / 2)

      // Confidence scales smoothly with number of recent sessions: 1 session -> 0.3, 5+ -> 0.8, 10+ -> 1.0
      const confidence = Math.min(1.0, 0.2 + (validWpms.length * 0.08))

      return {
        estimatedWpm: Math.round(medianWpm),
        confidence: Number(confidence.toFixed(2)),
        sampleCount: validWpms.length,
      }
    } catch {
      return {
        estimatedWpm: DEFAULT_NEUTRAL_SKILL,
        confidence: 0.1,
        sampleCount: 0,
      }
    }
  }
}
