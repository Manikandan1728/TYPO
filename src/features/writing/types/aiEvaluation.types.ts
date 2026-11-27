import type { WritingCategory, WritingDifficulty } from './writing.types'

/**
 * Typed evaluation service contract for Phase 2:
 * Intelligent AI & NLP Essay Evaluation.
 */

export type EvaluationCriterionType =
  | 'relevance'
  | 'grammar'
  | 'vocabulary'
  | 'coherence'
  | 'organization'
  | 'argument'
  | 'task_fulfilment'

export type ScoreTier = 'exemplary' | 'proficient' | 'developing' | 'needs_work'

export interface EvaluationCriterionFeedback {
  criterion: EvaluationCriterionType
  title: string
  scoreOutOfTen: number // 1 to 10
  tier: ScoreTier
  explanation: string
  strengths: string[]
  actionableImprovements: string[]
  examplesFound?: string[]
}

export interface EvaluationLexicalMetrics {
  typeTokenRatio: number // Lexical diversity (unique words / total words)
  averageSentenceLength: number // Words per sentence
  advancedWordCount: number
  readabilityScore: number // Estimated Flesch-Kincaid Reading Ease (0-100)
  transitionWordCount: number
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

export type EvaluationProviderType = 'live_api' | 'local_nlp' | 'mock_test'

export interface EvaluationResult {
  sessionId: string
  evaluatedAt: number
  evaluatorVersion: string
  providerType: EvaluationProviderType
  providerLabel: string // E.g. "Wordpace Local NLP Engine" or "Live AI Gateway"
  overallScoreOutOfTen: number
  overallBandScore?: string // E.g. "Band 7.5" for exam mode
  overallSummary: string
  lexicalMetrics: EvaluationLexicalMetrics
  criteria: EvaluationCriterionFeedback[]
  disclaimer: string
}

export interface IEvaluationProvider {
  evaluateEssay(request: EvaluationRequest): Promise<EvaluationResult>
}
