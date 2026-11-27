import type { EvaluationResult } from './aiEvaluation.types'

export type WritingCategory =
  | 'general'
  | 'argumentative'
  | 'analytical'
  | 'descriptive'
  | 'narrative'
  | 'technology'
  | 'education'
  | 'society'
  | 'environment'
  | 'exam'

export type WritingDifficulty = 'beginner' | 'intermediate' | 'advanced'

export type DurationOption =
  | '5m'
  | '10m'
  | '15m'
  | '20m'
  | '30m'
  | '45m'
  | 'custom'
  | 'untimed'

export interface EssayTopic {
  id: string
  title: string
  description: string
  category: WritingCategory
  difficulty: WritingDifficulty
  suggestedDuration: number // in seconds
  suggestedWordTarget: number
  writingGuidance?: string[]
  isCustom?: boolean
}

export interface SessionConfig {
  category: WritingCategory
  difficulty: WritingDifficulty
  durationOption: DurationOption
  durationSeconds: number // 0 indicates untimed
  customDurationMinutes?: number
  wordTarget: number
  strictMode: boolean // When true, pausing is disabled
  spellcheck: boolean
}

export type SessionState =
  | 'idle'
  | 'configured'
  | 'ready'
  | 'running'
  | 'paused'
  | 'time_expired'
  | 'submitted'
  | 'abandoned'

export interface SpeedTrendPoint {
  timestamp: number
  elapsedSeconds: number
  wpm: number
  wordCount: number
}

export interface WritingMetricsData {
  wordCount: number
  characterCount: number
  characterCountNoSpaces: number
  charactersEntered: number // excludes pasted characters
  charactersDeleted: number
  pasteCount: number
  charactersPasted: number
  paragraphCount: number
  grossWpm: number // entered characters / 5 / elapsed minutes
  compositionWpm: number // current essay words / elapsed minutes
  activeCompositionWpm: number // current essay words / active writing minutes
  totalElapsedSeconds: number
  activeWritingSeconds: number
  idleSeconds: number
  targetCompletionPercentage: number
  speedTrend: SpeedTrendPoint[]
}

export type EditorFontSize = 'sm' | 'base' | 'lg'

export interface WritingDraft {
  id: string
  topic: EssayTopic
  config: SessionConfig
  content: string
  state: SessionState
  metrics: WritingMetricsData
  startedAt: number | null
  lastActiveAt: number | null
  savedAt: number
  fontSize: EditorFontSize
}

export interface CompletedSession {
  id: string
  topic: EssayTopic
  config: SessionConfig
  content: string
  submittedAt: number
  metrics: WritingMetricsData
  timeExpired: boolean
  evaluation?: EvaluationResult
}

export interface TopicFilter {
  category?: WritingCategory | 'all'
  difficulty?: WritingDifficulty | 'all'
  searchQuery?: string
}

export const CATEGORY_LABELS: Record<WritingCategory, string> = {
  general: 'General Writing',
  argumentative: 'Argumentative',
  analytical: 'Analytical',
  descriptive: 'Descriptive',
  narrative: 'Narrative',
  technology: 'Technology',
  education: 'Education',
  society: 'Society & Culture',
  environment: 'Environment',
  exam: 'Exam-Oriented Practice',
}

export const DIFFICULTY_LABELS: Record<WritingDifficulty, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
}

export const DEFAULT_WORD_TARGETS: Record<WritingDifficulty, number> = {
  beginner: 150,
  intermediate: 300,
  advanced: 500,
}

export const DURATION_SECONDS: Record<Exclude<DurationOption, 'custom' | 'untimed'>, number> = {
  '5m': 5 * 60,
  '10m': 10 * 60,
  '15m': 15 * 60,
  '20m': 20 * 60,
  '30m': 30 * 60,
  '45m': 45 * 60,
}
