import { z } from 'zod'

export const MULTIPLAYER_PROTOCOL_VERSION = '1.0.0'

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
  message: stringSchema(),
  timestamp: z.number().nonnegative(),
})
export type ConnectionRevokedPayload = z.infer<typeof connectionRevokedSchema>

function stringSchema() {
  return z.string()
}
