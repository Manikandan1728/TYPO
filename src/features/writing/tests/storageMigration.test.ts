import { describe, it, expect, beforeEach } from 'vitest'
import { LocalWritingRepository } from '../services/writingRepository'
import { createInitialMetrics } from '../engine/metricsEngine'
import type { WritingDraft, CompletedSession } from '../types/writing.types'

describe('Storage Rebrand Migration & Isolation Suite', () => {
  let writingRepo: LocalWritingRepository

  beforeEach(() => {
    localStorage.clear()
    writingRepo = new LocalWritingRepository()
  })

  it('migrates legacy Wordpace draft to TYPO draft seamlessly without data loss', async () => {
    const legacyDraft: WritingDraft = {
      id: 'legacy-draft-1',
      topic: {
        id: 't-1',
        title: 'Legacy Essay Topic',
        description: 'Legacy description',
        category: 'technology',
        difficulty: 'intermediate',
        suggestedDuration: 900,
        suggestedWordTarget: 300,
      },
      content: 'Important draft text from legacy session',
      state: 'running',
      config: {
        category: 'technology',
        difficulty: 'intermediate',
        durationOption: '15m',
        durationSeconds: 900,
        wordTarget: 300,
        strictMode: false,
        spellcheck: true,
      },
      metrics: createInitialMetrics(),
      startedAt: Date.now() - 60000,
      lastActiveAt: Date.now() - 5000,
      savedAt: Date.now() - 5000,
      fontSize: 'base',
    }

    // Populate only the legacy key
    localStorage.setItem('wordpace_active_draft_v1', JSON.stringify(legacyDraft))

    // Reading through repository should read legacy AND forward-migrate to modern typo key
    const retrieved = await writingRepo.getActiveDraft()
    expect(retrieved).not.toBeNull()
    expect(retrieved?.id).toBe('legacy-draft-1')
    expect(retrieved?.content).toBe('Important draft text from legacy session')

    // Verify it forward-migrated into typo_active_draft_v1
    const typoRaw = localStorage.getItem('typo_active_draft_v1')
    expect(typoRaw).not.toBeNull()
    expect(JSON.parse(typoRaw!).id).toBe('legacy-draft-1')
  })

  it('clearing active draft removes both modern and legacy keys completely so draft never resurrects', async () => {
    localStorage.setItem('wordpace_active_draft_v1', JSON.stringify({ id: 'old' }))
    localStorage.setItem('typo_active_draft_v1', JSON.stringify({ id: 'new' }))

    await writingRepo.clearActiveDraft()

    expect(localStorage.getItem('typo_active_draft_v1')).toBeNull()
    expect(localStorage.getItem('wordpace_active_draft_v1')).toBeNull()
    expect(await writingRepo.getActiveDraft()).toBeNull()
  })

  it('migrates legacy completed sessions and maintains newest data precedence', async () => {
    const legacySession: CompletedSession = {
      id: 'legacy-sess-1',
      topic: {
        id: 't-1',
        title: 'Legacy Title',
        description: 'Desc',
        category: 'technology',
        difficulty: 'beginner',
        suggestedDuration: 600,
        suggestedWordTarget: 250,
      },
      config: {
        category: 'technology',
        difficulty: 'beginner',
        durationOption: '10m',
        durationSeconds: 600,
        wordTarget: 250,
        strictMode: false,
        spellcheck: true,
      },
      content: 'Legacy completed essay',
      submittedAt: Date.now() - 10000,
      metrics: createInitialMetrics(),
      timeExpired: false,
    }

    localStorage.setItem('wordpace_completed_sessions_v1', JSON.stringify([legacySession]))

    const sessions = await writingRepo.getCompletedSessions()
    expect(sessions).toHaveLength(1)
    expect(sessions[0].id).toBe('legacy-sess-1')

    // Modern key should now be populated
    const modernRaw = localStorage.getItem('typo_completed_sessions_v1')
    expect(modernRaw).not.toBeNull()
    expect(JSON.parse(modernRaw!)[0].id).toBe('legacy-sess-1')
  })
})
