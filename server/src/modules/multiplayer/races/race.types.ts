import { z } from 'zod'
import { type VehicleAvatarId } from '../rooms/room.types.js'

export const RACE_LIFECYCLE_STATES = [
  'preparing',
  'countdown',
  'racing',
  'finishing',
  'completed',
  'cancelled',
] as const

export type RaceLifecycleState = (typeof RACE_LIFECYCLE_STATES)[number]

export const RACE_COUNTDOWN_DURATION_MS = 3000
export const DEFAULT_RACE_TIMEOUT_MS = 10 * 60 * 1000 // 10 minutes maximum duration
export const SNAPSHOT_BROADCAST_INTERVAL_MS = 100 // 10 Hz
export const MAX_BATCH_INPUT_OPS = 20
export const INPUT_THROTTLE_WINDOW_MS = 1000
export const MAX_INPUTS_PER_SECOND = 40 // ~480 WPM physical upper threshold protection

export type InputOperationType = 'char' | 'backspace'

export interface RaceInputOp {
  readonly sequenceNumber: number
  readonly opType: InputOperationType
  readonly character?: string
  readonly clientTimestamp?: number
}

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

  // Authoritative progression
  readonly validatedCursorIndex: number // Correct characters completed
  readonly isStrictBlocked: boolean
  readonly uncorrectedErrorIndex: number | null // Position where mistyped character blocks advancement
  readonly lastAcknowledgedSeq: number

  // Authoritative raw metrics
  readonly totalInputs: number
  readonly correctInputs: number
  readonly incorrectInputs: number
  readonly corrections: number

  // Server-computed live rates
  readonly grossWpm: number
  readonly correctWpm: number
  readonly netWpm: number
  readonly accuracy: number
  readonly progressNormalized: number // 0.0 to 1.0 for renderer & UI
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

export interface PlayerFinishResult {
  readonly userId: string
  readonly username: string
  readonly displayName: string
  readonly vehicleId: VehicleAvatarId
  readonly rank: number
  readonly finishTimeMs: number // Time from officialStartAt to finish
  readonly grossWpm: number
  readonly correctWpm: number
  readonly netWpm: number
  readonly accuracy: number
  readonly totalInputs: number
  readonly correctInputs: number
  readonly incorrectInputs: number
  readonly corrections: number
  readonly isDNF: boolean
}

export interface FinalRaceResult {
  readonly raceId: string
  readonly roomId: string
  readonly completedAt: number
  readonly durationMs: number
  readonly passage: AuthoritativePassage
  readonly standings: readonly PlayerFinishResult[]
}

// ── Zod Schemas ──────────────────────────────────────────────────────────────
export const raceStartSchema = z.object({
  roomId: z.string().uuid(),
})

export const raceInputOpSchema = z.object({
  sequenceNumber: z.number().int().nonnegative(),
  opType: z.enum(['char', 'backspace']),
  character: z.string().length(1).optional(),
  clientTimestamp: z.number().optional(),
})

export const raceInputBatchSchema = z.object({
  raceId: z.string().uuid(),
  operations: z.array(raceInputOpSchema).min(1).max(MAX_BATCH_INPUT_OPS),
})

export const raceWithdrawSchema = z.object({
  raceId: z.string().uuid(),
})

export const raceRequestSnapshotSchema = z.object({
  raceId: z.string().uuid(),
})

export type RaceStartInput = z.infer<typeof raceStartSchema>
export type RaceInputBatchInput = z.infer<typeof raceInputBatchSchema>
export type RaceWithdrawInput = z.infer<typeof raceWithdrawSchema>
