import type { WritingCategory, WritingDifficulty } from './writing.types'

/**
 * Typed evaluation service contract for Phase 2.
 *
 * Defines the contract for automated essay evaluation (grammar, relevance,
 * vocabulary, coherence, organization, argument quality, and task fulfilment).
 * In Phase 1, no external LLM or fake scores are generated.
 */

export interface EvaluationCriterionFeedback {
  criterion: 'relevance' | 'grammar' | 'vocabulary' | 'coherence' | 'organization' | 'argument' | 'task_fulfilment'
  title: string
  scoreOutOfTen?: number
  explanation: string
  strengths: string[]
  actionableImprovements: string[]
}

export interface EvaluationRequest {
  sessionId: string
  topicTitle: string
  topicDescription: string
  category: WritingCategory
  difficulty: WritingDifficulty
  essayContent: string
  targetWordCount: number
  totalElapsedSeconds: number
  activeWritingSeconds: number
}

export interface EvaluationResult {
  sessionId: string
  evaluatedAt: number
  evaluatorVersion: string
  overallSummary: string
  criteria: EvaluationCriterionFeedback[]
  disclaimer: string // E.g. "Practice evaluation only. Does not represent official exam scoring."
}

export interface TopicProvider {
  getRandomTopic(filter?: { category?: WritingCategory | 'all'; difficulty?: WritingDifficulty | 'all' }): Promise<import('./writing.types').EssayTopic>
  getTopics(filter?: import('./writing.types').TopicFilter): Promise<import('./writing.types').EssayTopic[]>
  getTopicById(id: string): Promise<import('./writing.types').EssayTopic | null>
}
