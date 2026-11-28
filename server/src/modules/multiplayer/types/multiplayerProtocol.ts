import { z } from 'zod'

export const MULTIPLAYER_PROTOCOL_VERSION = '1.0.0'

export const CONNECTION_LIFECYCLE_STATES = [
  'idle',
  'connecting',
  'connected',
  'reconnecting',
  'disconnected',
  'revoked',
  'error',
  'auth_required',
  'server_unavailable',
] as const

export type ConnectionLifecycleState = (typeof CONNECTION_LIFECYCLE_STATES)[number]

export type SocketErrorCode =
  | 'UNAUTHENTICATED'
  | 'SESSION_EXPIRED'
  | 'SESSION_REVOKED'
  | 'ACCOUNT_DEACTIVATED'
  | 'INVALID_ORIGIN'
  | 'INVALID_PAYLOAD'
  | 'RATE_LIMITED'
  | 'PROTOCOL_MISMATCH'
  | 'DB_UNAVAILABLE'
  | 'INTERNAL_ERROR'
  | 'ALREADY_QUEUED'
  | 'ALREADY_IN_RACE'
  | 'ALREADY_IN_ROOM'
  | 'MATCH_NOT_FOUND'
  | 'MATCH_EXPIRED'
  | 'MATCH_ALREADY_RESOLVED'
  | 'INVITATION_NOT_FOUND'
  | 'INVITATION_EXPIRED'
  | 'INVITATION_NOT_ALLOWED'
  | 'RECIPIENT_UNAVAILABLE'
  | 'ROOM_FULL'
  | 'ROOM_NOT_JOINABLE'

export interface SocketErrorPayload {
  code: SocketErrorCode
  message: string
  timestamp: number
  details?: Record<string, unknown>
}

// Client -> Server schemas
export const connectionPingSchema = z.object({
  clientTime: z.number().nonnegative(),
  protocolVersion: z.string().default(MULTIPLAYER_PROTOCOL_VERSION),
})
export type ConnectionPingPayload = z.infer<typeof connectionPingSchema>

export const connectionSyncSchema = z.object({
  clientTime: z.number().nonnegative(),
})
export type ConnectionSyncPayload = z.infer<typeof connectionSyncSchema>

// Server -> Client schemas
export const connectionReadySchema = z.object({
  socketId: z.string(),
  userId: z.string(),
  username: z.string(),
  displayName: z.string(),
  serverTime: z.number().nonnegative(),
  protocolVersion: z.string(),
})
export type ConnectionReadyPayload = z.infer<typeof connectionReadySchema>

export const connectionPongSchema = z.object({
  clientTime: z.number().nonnegative(),
  serverTime: z.number().nonnegative(),
  receivedAt: z.number().nonnegative(),
})
export type ConnectionPongPayload = z.infer<typeof connectionPongSchema>

export const connectionRevokedSchema = z.object({
  reason: z.enum(['LOGOUT', 'SESSION_REVOKED', 'ALL_SESSIONS_REVOKED', 'ACCOUNT_DELETED']),
  message: z.string(),
  timestamp: z.number().nonnegative(),
})
export type ConnectionRevokedPayload = z.infer<typeof connectionRevokedSchema>

// ── Presence Schemas ────────────────────────────────────────────────────────
export const presenceUpdateActivitySchema = z.object({
  state: z.enum(['available', 'in_lobby', 'racing', 'writing', 'away', 'offline']),
  customLabel: z.string().max(64).optional(),
})
export type PresenceUpdateActivityPayload = z.infer<typeof presenceUpdateActivitySchema>

export const presenceUpdatePrivacySchema = z.object({
  shareOnlineStatus: z.boolean().optional(),
  allowRaceInvitations: z.boolean().optional(),
  shareCurrentActivity: z.boolean().optional(),
  doNotDisturb: z.boolean().optional(),
})
export type PresenceUpdatePrivacyPayload = z.infer<typeof presenceUpdatePrivacySchema>

// ── Race Invitation Schemas ─────────────────────────────────────────────────
export const invitationSendSchema = z.object({
  recipientId: z.string().min(1),
})
export type InvitationSendPayload = z.infer<typeof invitationSendSchema>

export const invitationRespondSchema = z.object({
  invitationId: z.string().min(1),
})
export type InvitationRespondPayload = z.infer<typeof invitationRespondSchema>

// ── Matchmaking Schemas ─────────────────────────────────────────────────────
export const matchmakingJoinSchema = z.object({
  preferredLength: z.enum(['short', 'medium', 'long']).optional(),
  preferredCategory: z.string().max(32).optional(),
  broadMatching: z.boolean().optional(),
})
export type MatchmakingJoinPayload = z.infer<typeof matchmakingJoinSchema>

export const matchmakingRespondOfferSchema = z.object({
  offerId: z.string().min(1),
  accepted: z.boolean(),
})
export type MatchmakingRespondOfferPayload = z.infer<typeof matchmakingRespondOfferSchema>

// ── Notification Schemas ────────────────────────────────────────────────────
export const notificationMarkReadSchema = z.object({
  notificationId: z.string().min(1),
})
export type NotificationMarkReadPayload = z.infer<typeof notificationMarkReadSchema>
