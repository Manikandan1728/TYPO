import { describe, it, expect, beforeEach } from 'vitest'
import { LocalWritingRepository } from '../services/writingRepository'
import type { WritingDraft, CompletedSession } from '../types/writing.types'
import { createInitialMetrics } from '../engine/metricsEngine'

describe('Writing Repository (Local Persistence)', () => {
  let repo: LocalWritingRepository

  beforeEach(() => {
    localStorage.clear()
    repo = new LocalWritingRepository()
  })

  it('returns null when no active draft exists', async () => {
    const draft = await repo.getActiveDraft()
    expect(draft).toBeNull()
  })

  it('saves, retrieves, and clears active writing drafts', async () => {
    const mockDraft: WritingDraft = {
      id: 'draft-123',
      topic: {
        id: 'gen-01',
        title: 'Solitude',
        description: 'Value of solitude',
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
      content: 'Here is my draft essay text...',
      state: 'running',
      metrics: createInitialMetrics(),
      startedAt: Date.now(),
      lastActiveAt: Date.now(),
      savedAt: Date.now(),
      fontSize: 'base',
    }

    await repo.saveDraft(mockDraft)

    const restored = await repo.getActiveDraft()
    expect(restored).not.toBeNull()
    expect(restored?.id).toBe('draft-123')
    expect(restored?.content).toBe('Here is my draft essay text...')

    await repo.clearActiveDraft()
    const afterClear = await repo.getActiveDraft()
    expect(afterClear).toBeNull()
  })

  it('saves completed sessions and sorts history by date descending', async () => {
    const s1: CompletedSession = {
      id: 'sess-1',
      topic: {
        id: 'gen-01',
        title: 'First Essay',
        description: 'First',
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
      content: 'First session content...',
      submittedAt: 1000,
      metrics: createInitialMetrics(),
      timeExpired: false,
    }

    const s2: CompletedSession = {
      ...s1,
      id: 'sess-2',
      topic: { ...s1.topic, title: 'Second Essay' },
      submittedAt: 2000,
    }

    await repo.saveCompletedSession(s1)
    await repo.saveCompletedSession(s2)

    const history = await repo.getCompletedSessions()
    expect(history.length).toBe(2)
    // Newest first (s2 at ts 2000, s1 at ts 1000)
    expect(history[0].id).toBe('sess-2')
    expect(history[1].id).toBe('sess-1')
  })

  it('deletes an individual completed session', async () => {
    const s: CompletedSession = {
      id: 'to-delete',
      topic: {
        id: 'gen-01',
        title: 'Essay',
        description: 'Desc',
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
      submittedAt: Date.now(),
      metrics: createInitialMetrics(),
      timeExpired: false,
    }

    await repo.saveCompletedSession(s)
    expect((await repo.getCompletedSessions()).length).toBe(1)

    await repo.deleteCompletedSession('to-delete')
    expect((await repo.getCompletedSessions()).length).toBe(0)
  })

  it('handles corrupted localStorage data without crashing', async () => {
    localStorage.setItem('wordpace_active_draft_v1', 'NOT_VALID_JSON{{{')
    localStorage.setItem('wordpace_completed_sessions_v1', 'NOT_VALID_JSON{{{')

    const draft = await repo.getActiveDraft()
    expect(draft).toBeNull()

    const sessions = await repo.getCompletedSessions()
    expect(sessions).toEqual([])
  })
})
