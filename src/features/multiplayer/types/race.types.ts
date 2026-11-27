import type { VehicleAvatarId } from './room.types'

export const RACE_COUNTDOWN_DURATION_MS = 3000

export type RaceLifecycleState =
  | 'preparing'
  | 'countdown'
  | 'racing'
  | 'finishing'
  | 'completed'
  | 'cancelled'

export interface AuthoritativePlayerState {
  readonly id: string
  readonly username: string
  readonly displayName: string
  readonly avatar: string
  readonly vehicleId: VehicleAvatarId
  readonly isConnected: boolean
  readonly isFinished: boolean
  readonly finishTimestamp: number | null
  readonly finalRank: number | null
  readonly isDNF: boolean
  readonly disqualifiedReason: string | null

  readonly validatedCursorIndex: number
  readonly isStrictBlocked: boolean
  readonly uncorrectedErrorIndex: number | null
  readonly lastAcknowledgedSeq: number

  readonly totalInputs: number
  readonly correctInputs: number
  readonly incorrectInputs: number
  readonly corrections: number

  readonly grossWpm: number
  readonly correctWpm: number
  readonly netWpm: number
  readonly accuracy: number
  readonly progressNormalized: number
  readonly currentRank: number
}

export interface AuthoritativePassage {
  readonly id: string
  readonly title: string
  readonly author: string
  readonly genre: string
  readonly lengthCategory: 'short' | 'medium' | 'long'
  readonly text: string
  readonly characterCount: number
  readonly wordCount: number
  readonly version: number
}

export interface RaceSnapshot {
  readonly raceId: string
  readonly roomId: string
  readonly state: RaceLifecycleState
  readonly version: number
  readonly serverTime: number
  readonly countdownStartAt: number
  readonly officialStartAt: number
  readonly deadlineAt: number
  readonly passage: {
    readonly id: string
    readonly title: string
    readonly author: string
    readonly lengthCategory: string
    readonly characterCount: number
    readonly wordCount: number
  }
  readonly players: readonly AuthoritativePlayerState[]
  readonly totalPlayers: number
  readonly finishedCount: number
}

export interface RaceInputOp {
  readonly sequenceNumber: number
  readonly opType: 'char' | 'backspace'
  readonly character?: string
  readonly clientTimestamp?: number
}
