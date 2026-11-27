import type { EssayTopic, TopicFilter, WritingCategory, WritingDifficulty } from '../types/writing.types'
import type { ITopicProvider } from './topicProvider'
import { ESSAY_TOPICS } from '../data/topics'

const RECENT_TOPICS_STORAGE_KEY = 'wordpace_recent_topics'
const CUSTOM_TOPICS_STORAGE_KEY = 'wordpace_custom_topics'
const MAX_RECENT_TRACKED = 20

export class LocalTopicProvider implements ITopicProvider {
  private topics: EssayTopic[] = [...ESSAY_TOPICS]
  private customTopics: EssayTopic[] = []
  private recentTopicIds: string[] = []

  constructor() {
    this.loadCustomTopics()
    this.loadRecentTopics()
  }

  private loadCustomTopics(): void {
    try {
      const stored = localStorage.getItem(CUSTOM_TOPICS_STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored) as EssayTopic[]
        if (Array.isArray(parsed)) {
          this.customTopics = parsed
          this.topics = [...ESSAY_TOPICS, ...this.customTopics]
        }
      }
    } catch {
      // Local storage unavailable or corrupted
      this.customTopics = []
    }
  }

  private loadRecentTopics(): void {
    try {
      const stored = localStorage.getItem(RECENT_TOPICS_STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored) as string[]
        if (Array.isArray(parsed)) {
          this.recentTopicIds = parsed
        }
      }
    } catch {
      this.recentTopicIds = []
    }
  }

  private markTopicRecent(id: string): void {
    this.recentTopicIds = [id, ...this.recentTopicIds.filter((tId) => tId !== id)].slice(0, MAX_RECENT_TRACKED)
    try {
      localStorage.setItem(RECENT_TOPICS_STORAGE_KEY, JSON.stringify(this.recentTopicIds))
    } catch {
      // Storage quota or disabled
    }
  }

  async getTopics(filter?: TopicFilter): Promise<EssayTopic[]> {
    let result = [...this.topics]

    if (filter?.category && filter.category !== 'all') {
      result = result.filter((t) => t.category === filter.category)
    }

    if (filter?.difficulty && filter.difficulty !== 'all') {
      result = result.filter((t) => t.difficulty === filter.difficulty)
    }

    if (filter?.searchQuery && filter.searchQuery.trim().length > 0) {
      const query = filter.searchQuery.toLowerCase().trim()
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(query) ||
          t.description.toLowerCase().includes(query) ||
          t.writingGuidance?.some((g) => g.toLowerCase().includes(query)),
      )
    }

    return result
  }

  async getTopicById(id: string): Promise<EssayTopic | null> {
    const topic = this.topics.find((t) => t.id === id)
    return topic || null
  }

  async getRandomTopic(options?: {
    category?: WritingCategory | 'all'
    difficulty?: WritingDifficulty | 'all'
    excludeIds?: string[]
  }): Promise<EssayTopic> {
    let pool = [...this.topics]

    if (options?.category && options.category !== 'all') {
      pool = pool.filter((t) => t.category === options.category)
    }

    if (options?.difficulty && options.difficulty !== 'all') {
      pool = pool.filter((t) => t.difficulty === options.difficulty)
    }

    const explicitExcludes = options?.excludeIds || []
    const allExcludes = new Set([...explicitExcludes, ...this.recentTopicIds])

    // Filter out recently served topics to prevent immediate repetition
    let eligible = pool.filter((t) => !allExcludes.has(t.id))

    // If all available topics in category/difficulty are in recent history, fall back to pool minus explicit excludes
    if (eligible.length === 0) {
      eligible = pool.filter((t) => !explicitExcludes.includes(t.id))
    }

    // Absolute fallback
    if (eligible.length === 0) {
      eligible = pool
    }

    if (eligible.length === 0) {
      return this.topics[0]
    }

    const randomIndex = Math.floor(Math.random() * eligible.length)
    const selected = eligible[randomIndex]
    this.markTopicRecent(selected.id)
    return selected
  }

  async addCustomTopic(topicInput: Omit<EssayTopic, 'id' | 'isCustom'>): Promise<EssayTopic> {
    const customTopic: EssayTopic = {
      ...topicInput,
      id: `custom-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      isCustom: true,
    }

    this.customTopics.push(customTopic)
    this.topics.push(customTopic)

    try {
      localStorage.setItem(CUSTOM_TOPICS_STORAGE_KEY, JSON.stringify(this.customTopics))
    } catch {
      // Storage unavailable
    }

    return customTopic
  }
}

export const localTopicProvider = new LocalTopicProvider()
