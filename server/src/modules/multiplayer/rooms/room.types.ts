import { z } from 'zod'

// ── Room Enums & Constraints ───────────────────────────────────────────
export const ROOM_LIFECYCLE_STATES = ['waiting', 'ready', 'closed'] as const
export type RoomLifecycleState = (typeof ROOM_LIFECYCLE_STATES)[number]

export type RoomType = 'private' | 'matchmade'

export const PASSAGE_CATEGORIES = [
  'technology',
  'literature',
  'philosophy',
  'science',
  'history',
  'nature',
  'sports',
  'general',
] as const
export type PassageCategory = (typeof PASSAGE_CATEGORIES)[number]

export const PASSAGE_LENGTHS = ['short', 'medium', 'long'] as const
export type PassageLength = (typeof PASSAGE_LENGTHS)[number]

export const VEHICLE_AVATARS = [
  'apex-gt',
  'phantom-r',
  'vortex-turbo',
  'spectre-s',
  'cyber-sport',
  'midnight-racer',
] as const
export type VehicleAvatarId = (typeof VEHICLE_AVATARS)[number]

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 6
export const DEFAULT_MAX_PLAYERS = 4
export const RECONNECT_GRACE_PERIOD_MS = 30000 // 30s
export const IDLE_ROOM_LIFETIME_MS = 30 * 60 * 1000 // 30 mins

// ── Room Models ────────────────────────────────────────────────────────

export interface RaceSettings {
  category: PassageCategory
  length: PassageLength
  difficulty: 'easy' | 'medium' | 'hard'
  maxPlayers: number
}

export interface RoomMemberPublic {
  id: string // Public player ID (userId)
  username: string
  displayName: string
  avatar: string
  vehicleId: VehicleAvatarId
  isReady: boolean
  isConnected: boolean
  isHost: boolean
  joinedAt: number
}

export interface RoomSnapshot {
  id: string // internal UUID
  code: string // 6-char alphanumeric code (e.g., 'WP9X7K')
  name: string
  hostId: string
  type: RoomType
  state: RoomLifecycleState
  version: number // Monotonically increasing mutation version
  settings: RaceSettings
  members: RoomMemberPublic[]
  createdAt: number
  updatedAt: number
}

// ── Zod Schemas for Client Events ──────────────────────────────────────

export const roomCreateSchema = z.object({
  name: z.string().trim().min(3).max(30).optional(),
  maxPlayers: z.number().int().min(MIN_PLAYERS).max(MAX_PLAYERS).default(DEFAULT_MAX_PLAYERS),
  category: z.enum(PASSAGE_CATEGORIES).default('general'),
  length: z.enum(PASSAGE_LENGTHS).default('medium'),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  vehicleId: z.enum(VEHICLE_AVATARS).default('apex-gt'),
})
export type RoomCreateInput = z.infer<typeof roomCreateSchema>

export const roomJoinSchema = z.object({
  code: z.string().trim().toUpperCase().length(6),
  vehicleId: z.enum(VEHICLE_AVATARS).default('apex-gt'),
})
export type RoomJoinInput = z.infer<typeof roomJoinSchema>

export const roomUpdateSettingsSchema = z.object({
  name: z.string().trim().min(3).max(30).optional(),
  maxPlayers: z.number().int().min(MIN_PLAYERS).max(MAX_PLAYERS).optional(),
  category: z.enum(PASSAGE_CATEGORIES).optional(),
  length: z.enum(PASSAGE_LENGTHS).optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
})
export type RoomUpdateSettingsInput = z.infer<typeof roomUpdateSettingsSchema>

export const roomSetReadySchema = z.object({
  isReady: z.boolean(),
})
export type RoomSetReadyInput = z.infer<typeof roomSetReadySchema>

export const roomSelectVehicleSchema = z.object({
  vehicleId: z.enum(VEHICLE_AVATARS),
})
export type RoomSelectVehicleInput = z.infer<typeof roomSelectVehicleSchema>

export const roomKickMemberSchema = z.object({
  targetUserId: z.string().min(1),
})
export type RoomKickMemberInput = z.infer<typeof roomKickMemberSchema>

// ── Room Error Codes ───────────────────────────────────────────────────

export type RoomErrorCode =
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'ROOM_CLOSED'
  | 'ALREADY_IN_ROOM'
  | 'NOT_IN_ROOM'
  | 'NOT_HOST'
  | 'INVALID_ROOM_CODE'
  | 'INVALID_SETTINGS'
  | 'USER_BLOCKED'
  | 'CANNOT_KICK_HOST'
  | 'RATE_LIMITED'
  | 'INSUFFICIENT_PLAYERS'
  | 'INTERNAL_ERROR'

export interface RoomErrorPayload {
  code: RoomErrorCode
  message: string
  details?: Record<string, unknown>
}
