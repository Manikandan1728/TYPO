/**
 * Core domain types and contracts for Wordpace Competitive Typing Arena & Practice.
 */

export type TypingMode = 'time' | 'words' | 'quote' | 'custom' | 'race'

export type ErrorPolicy = 'practice' | 'strict_race'

export type TypingSessionStatus =
  | 'idle'
  | 'configured'
  | 'ready'
  | 'countdown'
  | 'running'
  | 'paused'
  | 'completed'
  | 'time_expired'
  | 'abandoned'

export type CharacterState = 'untyped' | 'correct' | 'incorrect' | 'corrected' | 'extra'

export interface CharacterProgress {
  readonly char: string
  readonly state: CharacterState
  readonly typedChar?: string
  readonly timestamp?: number
}

export interface WordProgress {
  readonly wordIndex: number
  readonly characters: CharacterProgress[]
  readonly originalWord: string
  readonly isCompleted: boolean
  readonly hasErrors: boolean
}

export interface KeystrokeEvent {
  readonly key: string
  readonly expectedChar: string
  readonly timestamp: number
  readonly isCorrect: boolean
  readonly isBackspace: boolean
  readonly cursorIndex: number
}

export interface WpmSnapshot {
  readonly timestamp: number
  readonly elapsedSeconds: number
  readonly grossWpm: number
  readonly correctWpm: number
  readonly rawErrors: number
}

export interface CharacterWeakness {
  readonly char: string
  readonly totalAttempts: number
  readonly errorCount: number
  readonly errorRate: number // 0.0 to 1.0
  readonly averageLatencyMs?: number
}

export interface TypingMetrics {
  readonly grossWpm: number
  readonly correctWpm: number
  readonly netWpm: number
  readonly accuracyPercentage: number
  readonly consistencyPercentage: number
  readonly elapsedSeconds: number
  readonly totalCharactersTyped: number
  readonly correctCharacters: number
  readonly incorrectCharacters: number
  readonly correctedMistakes: number
  readonly uncorrectedMistakes: number
  readonly wpmSnapshots: WpmSnapshot[]
  readonly characterWeaknesses: Record<string, CharacterWeakness>
}

export interface TypingPassage {
  readonly id: string
  readonly title: string
  readonly author: string
  readonly genre: TypingGenre
  readonly lengthCategory: PassageLengthCategory
  readonly wordCount: number
  readonly characterCount: number
  readonly text: string
  readonly isVerifiedPublicDomain: boolean
}

export type TypingGenre =
  | 'literature'
  | 'science'
  | 'technology'
  | 'nature'
  | 'philosophy'
  | 'business'
  | 'academic'
  | 'general'

export type PassageLengthCategory = 'short' | 'medium' | 'long' | 'extended'

export interface TypingSessionConfig {
  readonly mode: TypingMode
  readonly errorPolicy: ErrorPolicy
  readonly timeLimitSeconds?: number // For 'time' mode: e.g. 15, 30, 60, 120
  readonly wordLimitCount?: number // For 'words' mode: e.g. 25, 50, 100
  readonly passageId?: string
  readonly customPassageText?: string
  readonly seed?: number // Deterministic seed for reproducible races
  readonly difficulty?: 'rookie' | 'amateur' | 'pro' | 'elite' | 'expert'
}

export interface TypingSessionResult {
  readonly id: string
  readonly date: string // ISO string
  readonly config: TypingSessionConfig
  readonly passage: {
    readonly id: string
    readonly title: string
    readonly author: string
    readonly wordCount: number
  }
  readonly metrics: TypingMetrics
  readonly completed: boolean
  readonly finishReason: 'completed' | 'time_expired' | 'abandoned'
  readonly raceDetails?: {
    readonly position: number // 1st, 2nd, etc.
    readonly totalParticipants: number
    readonly opponentNames: string[]
  }
}
