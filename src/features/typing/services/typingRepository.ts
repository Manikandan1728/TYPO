import type { CharacterWeakness, TypingSessionResult } from '../types/typing.types'

const SESSIONS_KEY = 'typo:typing_sessions'
const PERSONAL_BESTS_KEY = 'typo:typing_personal_bests'
const WEAKNESS_KEY = 'typo:typing_weakness_history'

const LEGACY_SESSIONS_KEY = 'wordpace:typing_sessions'
const LEGACY_PERSONAL_BESTS_KEY = 'wordpace:typing_personal_bests'
const LEGACY_WEAKNESS_KEY = 'wordpace:typing_weakness_history'

const MAX_SAVED_SESSIONS = 100

function getStoredItem(primaryKey: string, legacyKey: string): string | null {
  const current = localStorage.getItem(primaryKey)
  if (current !== null) return current
  const legacy = localStorage.getItem(legacyKey)
  if (legacy !== null) {
    try {
      localStorage.setItem(primaryKey, legacy)
    } catch {}
    return legacy
  }
  return null
}

export interface PersonalBestRecord {
  readonly mode: string
  readonly durationOrWords: string
  readonly wpm: number
  readonly accuracy: number
  readonly date: string
}

export interface TypingRepository {
  saveSession(session: TypingSessionResult): boolean
  getSessions(): TypingSessionResult[]
  getPersonalBests(): Record<string, PersonalBestRecord>
  getAggregateWeaknesses(): Record<string, CharacterWeakness>
  clearAll(): void
}

export class LocalTypingRepository implements TypingRepository {
  saveSession(session: TypingSessionResult): boolean {
    try {
      const existing = this.getSessions()
      const updated = [session, ...existing].slice(0, MAX_SAVED_SESSIONS)
      const serialized = JSON.stringify(updated)
      localStorage.setItem(SESSIONS_KEY, serialized)
      try {
        localStorage.setItem(LEGACY_SESSIONS_KEY, serialized)
      } catch {}

      this.updatePersonalBest(session)
      this.updateWeaknessStats(session.metrics.characterWeaknesses)
      return true
    } catch (err) {
      console.error('TYPO: Failed to save typing session', err)
      return false
    }
  }

  getSessions(): TypingSessionResult[] {
    try {
      const raw = getStoredItem(SESSIONS_KEY, LEGACY_SESSIONS_KEY)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    } catch (err) {
      console.error('TYPO: Corrupted typing sessions in storage', err)
      return []
    }
  }

  getPersonalBests(): Record<string, PersonalBestRecord> {
    try {
      const raw = getStoredItem(PERSONAL_BESTS_KEY, LEGACY_PERSONAL_BESTS_KEY)
      if (!raw) return {}
      const parsed = JSON.parse(raw)
      return typeof parsed === 'object' && parsed !== null ? parsed : {}
    } catch (err) {
      console.error('TYPO: Corrupted personal bests in storage', err)
      return {}
    }
  }

  getAggregateWeaknesses(): Record<string, CharacterWeakness> {
    try {
      const raw = getStoredItem(WEAKNESS_KEY, LEGACY_WEAKNESS_KEY)
      if (!raw) return {}
      const parsed = JSON.parse(raw)
      return typeof parsed === 'object' && parsed !== null ? parsed : {}
    } catch (err) {
      console.error('TYPO: Corrupted weakness history in storage', err)
      return {}
    }
  }

  clearAll(): void {
    try {
      localStorage.removeItem(SESSIONS_KEY)
      localStorage.removeItem(PERSONAL_BESTS_KEY)
      localStorage.removeItem(WEAKNESS_KEY)
      localStorage.removeItem(LEGACY_SESSIONS_KEY)
      localStorage.removeItem(LEGACY_PERSONAL_BESTS_KEY)
      localStorage.removeItem(LEGACY_WEAKNESS_KEY)
    } catch (err) {
      console.error('TYPO: Failed to clear typing storage', err)
    }
  }

  private updatePersonalBest(session: TypingSessionResult): void {
    try {
      const pbKey = `${session.config.mode}_${session.config.timeLimitSeconds ?? session.config.wordLimitCount ?? 'default'}`
      const bests = this.getPersonalBests()
      const current = bests[pbKey]

      if (!current || session.metrics.correctWpm > current.wpm) {
        bests[pbKey] = {
          mode: session.config.mode,
          durationOrWords: String(session.config.timeLimitSeconds ?? session.config.wordLimitCount ?? 'standard'),
          wpm: session.metrics.correctWpm,
          accuracy: session.metrics.accuracyPercentage,
          date: session.date,
        }
        const serialized = JSON.stringify(bests)
        localStorage.setItem(PERSONAL_BESTS_KEY, serialized)
        try {
          localStorage.setItem(LEGACY_PERSONAL_BESTS_KEY, serialized)
        } catch {}
      }
    } catch (err) {
      console.error('TYPO: Failed to update personal bests', err)
    }
  }

  private updateWeaknessStats(sessionWeaknesses: Record<string, CharacterWeakness>): void {
    try {
      const aggregate = this.getAggregateWeaknesses()

      for (const [char, stats] of Object.entries(sessionWeaknesses)) {
        if (!aggregate[char]) {
          aggregate[char] = {
            char,
            totalAttempts: stats.totalAttempts,
            errorCount: stats.errorCount,
            errorRate: stats.errorRate,
          }
        } else {
          const totalAttempts = aggregate[char].totalAttempts + stats.totalAttempts
          const errorCount = aggregate[char].errorCount + stats.errorCount
          const errorRate = totalAttempts > 0 ? errorCount / totalAttempts : 0
          aggregate[char] = {
            char,
            totalAttempts,
            errorCount,
            errorRate: Math.round(errorRate * 1000) / 1000,
          }
        }
      }

      const serialized = JSON.stringify(aggregate)
      localStorage.setItem(WEAKNESS_KEY, serialized)
      try {
        localStorage.setItem(LEGACY_WEAKNESS_KEY, serialized)
      } catch {}
    } catch (err) {
      console.error('TYPO: Failed to update weakness statistics', err)
    }
  }
}

export const typingRepository = new LocalTypingRepository()
