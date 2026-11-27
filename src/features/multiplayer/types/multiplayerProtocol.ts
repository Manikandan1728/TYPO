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

export interface ConnectionPingPayload {
  clientTime: number
  protocolVersion?: string
}

export interface ConnectionSyncPayload {
  clientTime: number
}

export interface ConnectionReadyPayload {
  socketId: string
  userId: string
  username: string
  displayName: string
  serverTime: number
  protocolVersion: string
}

export interface ConnectionPongPayload {
  clientTime: number
  serverTime: number
  receivedAt: number
}

export interface ConnectionRevokedPayload {
  reason: 'LOGOUT' | 'SESSION_REVOKED' | 'ALL_SESSIONS_REVOKED' | 'ACCOUNT_DELETED'
  message: string
  timestamp: number
}

export type ConnectionLifecycleState =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'auth_required'
  | 'server_unavailable'
