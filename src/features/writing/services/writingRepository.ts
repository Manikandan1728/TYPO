import type { WritingDraft, CompletedSession } from '../types/writing.types'

export interface IWritingRepository {
  /** Saves or updates the active draft */
  saveDraft(draft: WritingDraft): Promise<void>
  /** Retrieves the active draft if one exists */
  getActiveDraft(): Promise<WritingDraft | null>
  /** Deletes the active draft */
  clearActiveDraft(): Promise<void>

  /** Saves a completed session */
  saveCompletedSession(session: CompletedSession): Promise<void>
  /** Retrieves all completed sessions sorted by date descending */
  getCompletedSessions(): Promise<CompletedSession[]>
  /** Retrieves a completed session by id */
  getCompletedSessionById(id: string): Promise<CompletedSession | null>
  /** Updates an existing completed session (e.g. adding evaluation) */
  updateSessionEvaluation(id: string, evaluation: import('../types/aiEvaluation.types').EvaluationResult): Promise<void>
  /** Deletes a completed session */
  deleteCompletedSession(id: string): Promise<void>
  /** Clears all completed sessions */
  clearAllHistory(): Promise<void>
}

const STORAGE_KEYS = {
  ACTIVE_DRAFT: 'wordpace_active_draft_v1',
  COMPLETED_SESSIONS: 'wordpace_completed_sessions_v1',
  SETTINGS: 'wordpace_editor_settings_v1',
} as const

export class LocalWritingRepository implements IWritingRepository {
  async saveDraft(draft: WritingDraft): Promise<void> {
    try {
      const serialized = JSON.stringify(draft)
      localStorage.setItem(STORAGE_KEYS.ACTIVE_DRAFT, serialized)
    } catch (err) {
      console.warn('Wordpace: Failed to save draft to localStorage', err)
      const isQuota =
        err instanceof Error &&
        (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED')
      throw new Error(
        isQuota
          ? 'Browser storage quota exceeded. Please clear older essays in Writing History.'
          : 'Local storage write failed. Your essay remains safe in memory.',
      )
    }
  }

  async getActiveDraft(): Promise<WritingDraft | null> {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ACTIVE_DRAFT)
      if (!data) return null
      const parsed = JSON.parse(data) as WritingDraft
      // Basic schema check
      if (!parsed || !parsed.id || typeof parsed.content !== 'string' || !parsed.topic) {
        return null
      }
      return parsed
    } catch (err) {
      console.warn('Wordpace: Corrupted active draft in storage', err)
      return null
    }
  }

  async clearActiveDraft(): Promise<void> {
    try {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_DRAFT)
    } catch {
      // Ignore removal failure
    }
  }

  async saveCompletedSession(session: CompletedSession): Promise<void> {
    try {
      const existing = await this.getCompletedSessions()
      const updated = [session, ...existing.filter((s) => s.id !== session.id)]
      localStorage.setItem(STORAGE_KEYS.COMPLETED_SESSIONS, JSON.stringify(updated))
      // Verify persistence succeeded before clearing draft
      const verify = localStorage.getItem(STORAGE_KEYS.COMPLETED_SESSIONS)
      if (!verify || !verify.includes(session.id)) {
        throw new Error('Persistence verification failed.')
      }
      // Clear draft only after completed session is successfully verified
      await this.clearActiveDraft()
    } catch (err) {
      console.warn('Wordpace: Failed to save completed session', err)
      throw new Error('Could not persist completed session to storage. Active draft is preserved.')
    }
  }

  async getCompletedSessions(): Promise<CompletedSession[]> {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.COMPLETED_SESSIONS)
      if (!data) return []
      const parsed = JSON.parse(data) as CompletedSession[]
      if (!Array.isArray(parsed)) return []
      return parsed.sort((a, b) => b.submittedAt - a.submittedAt)
    } catch (err) {
      console.warn('Wordpace: Corrupted session history in storage', err)
      return []
    }
  }

  async getCompletedSessionById(id: string): Promise<CompletedSession | null> {
    const sessions = await this.getCompletedSessions()
    return sessions.find((s) => s.id === id) || null
  }

  async updateSessionEvaluation(
    id: string,
    evaluation: import('../types/aiEvaluation.types').EvaluationResult,
  ): Promise<void> {
    try {
      const existing = await this.getCompletedSessions()
      const index = existing.findIndex((s) => s.id === id)
      if (index === -1) return
      existing[index] = { ...existing[index], evaluation }
      localStorage.setItem(STORAGE_KEYS.COMPLETED_SESSIONS, JSON.stringify(existing))
    } catch (err) {
      console.warn('Wordpace: Failed to update session evaluation', err)
    }
  }

  async deleteCompletedSession(id: string): Promise<void> {
    try {
      const existing = await this.getCompletedSessions()
      const updated = existing.filter((s) => s.id !== id)
      localStorage.setItem(STORAGE_KEYS.COMPLETED_SESSIONS, JSON.stringify(updated))
    } catch (err) {
      console.warn('Wordpace: Failed to delete session', err)
    }
  }

  async clearAllHistory(): Promise<void> {
    try {
      localStorage.removeItem(STORAGE_KEYS.COMPLETED_SESSIONS)
    } catch {
      // Ignore
    }
  }
}

export const localWritingRepository = new LocalWritingRepository()
