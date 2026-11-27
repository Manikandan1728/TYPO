/**
 * Types and contracts for the Wordpace Racing Simulation Engine.
 */

export type RaceStatus = 'idle' | 'countdown' | 'in_progress' | 'finished' | 'aborted'

export type OpponentDifficulty = 'rookie' | 'amateur' | 'pro' | 'elite' | 'expert'

export interface OpponentProfile {
  readonly id: string
  readonly name: string
  readonly difficulty: OpponentDifficulty
  readonly minWpm: number
  readonly maxWpm: number
  readonly targetWpm: number
  readonly variance: number // Speed fluctuation amplitude
  readonly errorFrequency: number // Probability of simulated hesitation
  readonly carColor: string
  readonly carNumber: number
}

export type ParticipantStatus = 'waiting' | 'racing' | 'finished' | 'dnf'

export interface RaceParticipant {
  readonly id: string
  readonly name: string
  readonly isPlayer: boolean
  readonly laneIndex: number
  readonly carColor: string
  readonly carNumber: number
  readonly progress: number // Normalized 0.0 to 1.0
  readonly currentWpm: number
  readonly targetWpm: number
  readonly finishTimeSeconds?: number
  readonly rank?: number
  readonly status: ParticipantStatus
}

export interface RaceStateSnapshot {
  readonly raceId: string
  readonly status: RaceStatus
  readonly countdownValue: number // 3, 2, 1, 0 (GO)
  readonly elapsedSeconds: number
  readonly participants: readonly RaceParticipant[]
  readonly leaderId: string
  readonly finishOrder: readonly string[]
  readonly isPlayerFinished: boolean
  readonly playerRank?: number
}

export interface RaceConfig {
  readonly raceId: string
  readonly passageLengthChars: number
  readonly difficulty: OpponentDifficulty
  readonly opponentCount: number // Default 3 (total 4 lanes)
  readonly seed?: number
  readonly countdownDurationMs?: number
}
