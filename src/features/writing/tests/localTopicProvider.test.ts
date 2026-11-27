import { describe, it, expect, beforeEach } from 'vitest'
import { LocalTopicProvider } from '../services/localTopicProvider'
import { ESSAY_TOPICS } from '../data/topics'

describe('Local Topic Provider', () => {
  let provider: LocalTopicProvider

  beforeEach(() => {
    localStorage.clear()
    provider = new LocalTopicProvider()
  })

  it('contains at least 100 curated essay topics', () => {
    expect(ESSAY_TOPICS.length).toBeGreaterThanOrEqual(100)
  })

  it('provides topics across all 10 distinct categories', async () => {
    const allTopics = await provider.getTopics()
    const categories = new Set(allTopics.map((t) => t.category))
    expect(categories.size).toBe(10)
    expect(categories.has('general')).toBe(true)
    expect(categories.has('argumentative')).toBe(true)
    expect(categories.has('analytical')).toBe(true)
    expect(categories.has('descriptive')).toBe(true)
    expect(categories.has('narrative')).toBe(true)
    expect(categories.has('technology')).toBe(true)
    expect(categories.has('education')).toBe(true)
    expect(categories.has('society')).toBe(true)
    expect(categories.has('environment')).toBe(true)
    expect(categories.has('exam')).toBe(true)
  })

  it('filters topics by category accurately', async () => {
    const techTopics = await provider.getTopics({ category: 'technology' })
    expect(techTopics.length).toBeGreaterThan(0)
    expect(techTopics.every((t) => t.category === 'technology')).toBe(true)
  })

  it('filters topics by difficulty accurately', async () => {
    const advancedTopics = await provider.getTopics({ difficulty: 'advanced' })
    expect(advancedTopics.length).toBeGreaterThan(0)
    expect(advancedTopics.every((t) => t.difficulty === 'advanced')).toBe(true)
  })

  it('searches topics by keyword in title and description', async () => {
    const results = await provider.getTopics({ searchQuery: 'artificial intelligence' })
    expect(results.length).toBeGreaterThan(0)
    expect(
      results.some((t) =>
        t.title.toLowerCase().includes('artificial intelligence') ||
        t.description.toLowerCase().includes('artificial intelligence'),
      ),
    ).toBe(true)
  })

  it('prevents immediate topic repetition when generating random topics', async () => {
    const first = await provider.getRandomTopic({ category: 'general' })
    const second = await provider.getRandomTopic({ category: 'general' })
    // With 11 topics in general, the second draw should not immediately repeat the first
    expect(second.id).not.toBe(first.id)
  })

  it('adds and persists user-defined custom topics', async () => {
    const custom = await provider.addCustomTopic({
      title: 'The Architecture of Clean Software',
      description: 'Discuss modular boundaries and testability in large applications.',
      category: 'technology',
      difficulty: 'advanced',
      suggestedDuration: 1200,
      suggestedWordTarget: 500,
    })

    expect(custom.id).toContain('custom-')
    expect(custom.isCustom).toBe(true)

    const fetched = await provider.getTopicById(custom.id)
    expect(fetched).not.toBeNull()
    expect(fetched?.title).toBe('The Architecture of Clean Software')
  })
})
