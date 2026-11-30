export type ArenaCategory =
  | 'technology'
  | 'education'
  | 'science'
  | 'environment'
  | 'society'
  | 'business'
  | 'general'
  | 'ielts'
  | 'toefl'
  | 'gre'
  | 'narrative'

export type ArenaDifficulty = 'beginner' | 'intermediate' | 'advanced'

export interface ArenaConfig {
  category: ArenaCategory
  difficulty: ArenaDifficulty
  targetWords: number
  durationMinutes: number
}

export interface ArenaTopic {
  id: string
  title: string
  description: string
  category: string
  difficulty: string
  writingGuidance: string[]
  isAiGenerated: boolean
}

export interface ArenaMetrics {
  wordCount: number
  charCount: number
  keystrokes: number
  backspaces: number
  pastedChars: number
  elapsedSeconds: number
  remainingSeconds: number
  compositionWpm: number
  grossWpm: number
  targetWpm: number
  accuracy: number
  wpmTimeline: Array<{ second: number; wpm: number; words: number }>
}

export interface ArenaCriterionResult {
  criterion: string
  title: string
  scoreOutOfTen: number
  scorePercentage: number
  weightPercentage: number
  tier: 'exemplary' | 'proficient' | 'developing' | 'needs_work'
  explanation: string
  strengths: string[]
  actionableImprovements: string[]
}

export interface ArenaCorrection {
  originalExcerpt: string
  suggestedCorrection: string
  explanation: string
  category: 'grammar' | 'style' | 'mechanics' | 'vocabulary'
  severity: 'error' | 'suggestion'
  startIndex?: number
  endIndex?: number
}

export interface ArenaPracticeItem {
  title: string
  description: string
  targetArea: string
  suggestedPrompt?: string
}

export interface ArenaEvaluationResult {
  id: string
  evaluationStatus?: 'evaluated' | 'insufficient_content' | 'non_evaluable' | 'evaluation_failed'
  isEvaluable?: boolean
  evaluabilityReason?: string
  overallScoreOutOfTen: number | null
  overallSummary: string
  criteria: ArenaCriterionResult[]
  corrections: ArenaCorrection[]
  practicePlan: ArenaPracticeItem[]
  providerLabel?: string
  modelIdentifier?: string
  processingTimeMs?: number
}
