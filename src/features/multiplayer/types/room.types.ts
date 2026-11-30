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
export const RECONNECT_GRACE_PERIOD_MS = 30000

export interface RaceSettings {
  category: PassageCategory
  length: PassageLength
  difficulty: 'easy' | 'medium' | 'hard'
  maxPlayers: number
}

export interface RoomMemberPublic {
  id: string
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
  id: string
  code: string
  name: string
  hostId: string
  type: RoomType
  state: RoomLifecycleState
  version: number
  settings: RaceSettings
  members: RoomMemberPublic[]
  createdAt: number
  updatedAt: number
}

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
  | 'INTERNAL_ERROR'

export interface RoomErrorPayload {
  code: RoomErrorCode
  message: string
  details?: Record<string, unknown>
}
