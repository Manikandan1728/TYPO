import { describe, it, expect, beforeEach, vi } from 'vitest'
import { LocalWritingRepository } from '../services/writingRepository'
import type { CompletedSession, WritingDraft } from '../types/writing.types'
import { createInitialMetrics } from '../engine/metricsEngine'

describe('Writing Storage Hardening & Integrity', () => {
  let repo: LocalWritingRepository

  beforeEach(() => {
    localStorage.clear()
    repo = new LocalWritingRepository()
  })

  it('retains active draft if persisting completed session fails', async () => {
    const draft: WritingDraft = {
      id: 'draft-preserve',
      topic: {
        id: 'gen-01',
        title: 'Draft',
        description: 'Preserve me',
        category: 'general',
        difficulty: 'beginner',
        suggestedDuration: 600,
        suggestedWordTarget: 200,
      },
      config: {
        category: 'general',
        difficulty: 'beginner',
        durationOption: '10m',
        durationSeconds: 600,
        wordTarget: 200,
        strictMode: false,
        spellcheck: true,
      },
      content: 'Important unsubmitted work',
      state: 'running',
      metrics: createInitialMetrics(),
      startedAt: Date.now(),
      lastActiveAt: Date.now(),
      savedAt: Date.now(),
      fontSize: 'base',
    }

    await repo.saveDraft(draft)
    expect(await repo.getActiveDraft()).not.toBeNull()

    // Mock localStorage.setItem to simulate QuotaExceededError or write failure
    const originalSetItem = localStorage.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key: string, value: string) => {
      if (key === 'wordpace_completed_sessions_v1' || key === 'typo_completed_sessions_v1') {
        const error = new Error('QuotaExceededError')
        error.name = 'QuotaExceededError'
        throw error
      }
      return originalSetItem.call(localStorage, key, value)
    })

    const session: CompletedSession = {
      id: 'sess-fail',
      topic: draft.topic,
      config: draft.config,
      content: draft.content,
      submittedAt: Date.now(),
      metrics: draft.metrics,
      timeExpired: false,
    }

    await expect(repo.saveCompletedSession(session)).rejects.toThrow(/Active draft is preserved/)

    // Draft MUST still exist!
    const preservedDraft = await repo.getActiveDraft()
    expect(preservedDraft).not.toBeNull()
    expect(preservedDraft?.content).toBe('Important unsubmitted work')

    vi.restoreAllMocks()
  })

  it('provides descriptive error when saveDraft hits quota limits', async () => {
    const draft: WritingDraft = {
      id: 'draft-quota',
      topic: {
        id: 'gen-01',
        title: 'Quota',
        description: 'Quota test',
        category: 'general',
        difficulty: 'beginner',
        suggestedDuration: 600,
        suggestedWordTarget: 200,
      },
      config: {
        category: 'general',
        difficulty: 'beginner',
        durationOption: '10m',
        durationSeconds: 600,
        wordTarget: 200,
        strictMode: false,
        spellcheck: true,
      },
      content: 'Text',
      state: 'running',
      metrics: createInitialMetrics(),
      startedAt: Date.now(),
      lastActiveAt: Date.now(),
      savedAt: Date.now(),
      fontSize: 'base',
    }

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      const error = new Error('QuotaExceededError')
      error.name = 'QuotaExceededError'
      throw error
    })

    await expect(repo.saveDraft(draft)).rejects.toThrow(/quota exceeded/i)

    vi.restoreAllMocks()
  })
})
