import type { EssayTopic, TopicFilter, WritingCategory, WritingDifficulty } from '../types/writing.types'

export interface ITopicProvider {
  /**
   * Retrieves topics matching an optional filter.
   */
  getTopics(filter?: TopicFilter): Promise<EssayTopic[]>

  /**
   * Retrieves a topic by its unique identifier.
   */
  getTopicById(id: string): Promise<EssayTopic | null>

  /**
   * Selects a random topic according to criteria, avoiding recently selected topics.
   */
  getRandomTopic(options?: {
    category?: WritingCategory | 'all'
    difficulty?: WritingDifficulty | 'all'
    excludeIds?: string[]
  }): Promise<EssayTopic>

  /**
   * Adds a user-defined custom topic.
   */
  addCustomTopic(topic: Omit<EssayTopic, 'id' | 'isCustom'>): Promise<EssayTopic>
}
