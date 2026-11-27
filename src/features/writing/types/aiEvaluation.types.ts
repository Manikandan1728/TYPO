import type { WritingCategory, WritingDifficulty } from './writing.types'

/**
 * Supported Evaluation Modes:
 * - 'quick': Local deterministic heuristic analysis (offline, zero data transmission).
 * - 'deep_ai': Server-side Generative AI analysis with semantic grounding, structured rubric scoring,
 *              grammar/style corrections, evidence annotations, and practice recommendations.
 */
export type EvaluationMode = 'quick' | 'deep_ai'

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
  scoreOutOfTen: number // 1 to 10 (or weighted score mapped to 1-10)
  scorePercentage?: number // 0 to 100
  weightPercentage?: number // e.g. 25%
  tier: ScoreTier
  explanation: string
  strengths: string[]
  actionableImprovements: string[]
  examplesFound?: string[]
}

export interface TextCorrection {
  originalExcerpt: string
  suggestedCorrection: string
  explanation: string
  category: 'grammar' | 'style' | 'mechanics' | 'vocabulary'
  severity: 'error' | 'suggestion'
  startIndex?: number
  endIndex?: number
}

export interface PracticeExercise {
  title: string
  description: string
  targetArea: string
  suggestedPrompt?: string
}

export interface EvaluationLexicalMetrics {
  typeTokenRatio: number // Lexical diversity (unique words / total words)
  averageSentenceLength: number // Words per sentence
  advancedWordCount: number
  readabilityScore: number // Estimated Flesch-Kincaid Reading Ease (0-100)
  transitionWordCount: number
  measuredDurationMs?: number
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
  mode?: EvaluationMode
  rubricId?: string
}

export type EvaluationProviderType = 'live_api' | 'local_nlp' | 'mock_test'

export interface EvaluationResult {
  id?: string
  sessionId: string
  mode: EvaluationMode
  evaluatedAt: number
  evaluatorVersion: string
  providerType: EvaluationProviderType
  providerLabel: string // E.g. "Wordpace Local NLP Engine" or "Google Gemini 2.5 Pro"
  modelIdentifier?: string
  rubricVersion?: string
  promptVersion?: string
  overallScoreOutOfTen: number
  overallBandScore?: string // E.g. "Wordpace Proficient Practice Descriptor"
  overallSummary: string
  lexicalMetrics: EvaluationLexicalMetrics
  criteria: EvaluationCriterionFeedback[]
  corrections?: TextCorrection[]
  practicePlan?: PracticeExercise[]
  limitations?: string[]
  disclaimer: string
  processingTimeMs?: number
}

export interface IEvaluationProvider {
  evaluateEssay(request: EvaluationRequest): Promise<EvaluationResult>
}
