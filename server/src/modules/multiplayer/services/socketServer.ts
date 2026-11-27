import type { Server as HttpServer } from 'http'
import { Server as SocketIOServer, type Socket } from 'socket.io'
import { parse as parseCookie } from 'cookie'
import { db } from '../../../db/databaseStore.js'
import { sessionService } from '../../auth/services/sessionService.js'
import { connectionManager } from './connectionManager.js'
import {
  connectionPingSchema,
  connectionSyncSchema,
  MULTIPLAYER_PROTOCOL_VERSION,
  type SocketErrorPayload,
  type ConnectionReadyPayload,
  type ConnectionPongPayload,
} from '../types/multiplayerProtocol.js'

const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
]

/**
 * Validates whether an incoming handshake origin is permitted.
 */
export function isAllowedOrigin(origin?: string): boolean {
  if (!origin) return true // Allow non-browser tools (e.g. server-to-server or test clients)
  if (ALLOWED_ORIGINS.includes(origin)) return true
  if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) return true
  return false
}

export interface SocketServerOptions {
  pingInterval?: number
  pingTimeout?: number
  maxPayloadBytes?: number
}

/**
 * Initializes and binds the authoritative Socket.IO server to the HTTP server.
 */
export function createSocketServer(httpServer: HttpServer, options: SocketServerOptions = {}) {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (isAllowedOrigin(origin)) {
          callback(null, true)
        } else {
          callback(new Error('INVALID_ORIGIN'))
        }
      },
      credentials: true,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
    maxHttpBufferSize: options.maxPayloadBytes ?? 64 * 1024, // 64 KB limit
    pingInterval: options.pingInterval ?? 25000,
    pingTimeout: options.pingTimeout ?? 20000,
    connectTimeout: 10000,
  })

  // ── Authentication Handshake Middleware ─────────────────────────────────────
  io.use(async (socket: Socket, next) => {
    try {
      // 1. Origin verification
      const origin = socket.handshake.headers.origin
      if (!isAllowedOrigin(origin)) {
        const error = new Error('INVALID_ORIGIN: Origin not allowed')
        ;(error as unknown as { data: SocketErrorPayload }).data = {
          code: 'INVALID_ORIGIN',
          message: 'Connection origin rejected by security policy.',
          timestamp: Date.now(),
        }
        return next(error)
      }

      // 2. Cookie extraction
      const rawCookieHeader = socket.handshake.headers.cookie
      if (!rawCookieHeader) {
        const error = new Error('UNAUTHENTICATED: Missing session cookie')
        ;(error as unknown as { data: SocketErrorPayload }).data = {
          code: 'UNAUTHENTICATED',
          message: 'Authentication required. No session cookie detected.',
          timestamp: Date.now(),
        }
        return next(error)
      }

      const cookies = parseCookie(rawCookieHeader)
      const token = cookies[sessionService.SESSION_COOKIE_NAME]
      if (!token) {
        const error = new Error('UNAUTHENTICATED: Session cookie empty')
        ;(error as unknown as { data: SocketErrorPayload }).data = {
          code: 'UNAUTHENTICATED',
          message: 'Valid session cookie required for multiplayer.',
          timestamp: Date.now(),
        }
        return next(error)
      }

      // 3. Database session lookup & validation
      let sessionWithUser
      try {
        sessionWithUser = await sessionService.validateSessionToken(token)
      } catch (dbError) {
        console.error('Socket handshake database error:', dbError)
        const error = new Error('DB_UNAVAILABLE: Unable to verify session')
        ;(error as unknown as { data: SocketErrorPayload }).data = {
          code: 'DB_UNAVAILABLE',
          message: 'Database temporarily unavailable. Unable to verify credentials.',
          timestamp: Date.now(),
        }
        return next(error)
      }

      if (!sessionWithUser) {
        const error = new Error('UNAUTHENTICATED: Invalid or expired session')
        ;(error as unknown as { data: SocketErrorPayload }).data = {
          code: 'UNAUTHENTICATED',
          message: 'Session token invalid or expired.',
          timestamp: Date.now(),
        }
        return next(error)
      }

      // Check session expiry explicitly
      if (new Date(sessionWithUser.expiresAt) < new Date()) {
        const error = new Error('SESSION_EXPIRED: Session has expired')
        ;(error as unknown as { data: SocketErrorPayload }).data = {
          code: 'SESSION_EXPIRED',
          message: 'Session has expired. Please log in again.',
          timestamp: Date.now(),
        }
        return next(error)
      }

      // Check account status
      if (sessionWithUser.user.accountStatus !== 'ACTIVE') {
        const error = new Error('ACCOUNT_DEACTIVATED: User account is inactive')
        ;(error as unknown as { data: SocketErrorPayload }).data = {
          code: 'ACCOUNT_DEACTIVATED',
          message: 'Account is deactivated or deleted.',
          timestamp: Date.now(),
        }
        return next(error)
      }

      // Protocol version negotiation
      const clientProtocol = String(socket.handshake.query.v || MULTIPLAYER_PROTOCOL_VERSION)
      if (clientProtocol.split('.')[0] !== MULTIPLAYER_PROTOCOL_VERSION.split('.')[0]) {
        const error = new Error('PROTOCOL_MISMATCH: Incompatible protocol version')
        ;(error as unknown as { data: SocketErrorPayload }).data = {
          code: 'PROTOCOL_MISMATCH',
          message: `Incompatible protocol version ${clientProtocol}. Expected ${MULTIPLAYER_PROTOCOL_VERSION}`,
          timestamp: Date.now(),
        }
        return next(error)
      }

      // 4. Attach authenticated context to socket
      const profile = await db.findProfileByUserId(sessionWithUser.userId)
      const username = profile?.username || sessionWithUser.user.email.split('@')[0]
      const displayName = profile?.displayName || username

      socket.data.user = {
        id: sessionWithUser.userId,
        email: sessionWithUser.user.email,
        username,
        displayName,
      }
      socket.data.session = {
        id: sessionWithUser.id,
        tokenHash: sessionWithUser.tokenHash,
      }
      socket.data.protocolVersion = clientProtocol

      next()
    } catch (err) {
      console.error('Socket handshake unexpected error:', err)
      const error = new Error('INTERNAL_ERROR: Handshake exception')
      ;(error as unknown as { data: SocketErrorPayload }).data = {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error during handshake.',
        timestamp: Date.now(),
      }
      next(error)
    }
  })

  // ── Connection Lifecycle & Event Handlers ──────────────────────────────────
  io.on('connection', (socket: Socket) => {
    const user = socket.data.user
    const session = socket.data.session
    const protocolVersion = socket.data.protocolVersion

    // Register with ConnectionManager
    connectionManager.register(socket, {
      socketId: socket.id,
      userId: user.id,
      sessionId: session.id,
      tokenHash: session.tokenHash,
      username: user.username,
      displayName: user.displayName || user.username,
      connectedAt: Date.now(),
      lastActivityAt: Date.now(),
      protocolVersion,
    })

    // Emit connection:ready handshake payload to client
    socket.emit('connection:ready', {
      socketId: socket.id,
      userId: user.id,
      username: user.username,
      displayName: user.displayName || user.username,
      serverTime: Date.now(),
      protocolVersion,
    } satisfies ConnectionReadyPayload)

    // Per-socket rate limiter: max 60 pings/min
    let pingCount = 0
    let windowStart = Date.now()

    // ── Client -> Server: connection:ping ───────────────────────────────────
    socket.on('connection:ping', (rawPayload: unknown, ack?: (res: ConnectionPongPayload | SocketErrorPayload) => void) => {
      connectionManager.touch(socket.id)
      const now = Date.now()

      // Bounded rate limit check
      if (now - windowStart > 60000) {
        windowStart = now
        pingCount = 0
      }
      pingCount++
      if (pingCount > 60) {
        const errPayload: SocketErrorPayload = {
          code: 'RATE_LIMITED',
          message: 'Too many ping requests. Throttled.',
          timestamp: now,
        }
        socket.emit('connection:error', errPayload)
        if (typeof ack === 'function') ack(errPayload)
        return
      }

      // Payload validation
      const parsed = connectionPingSchema.safeParse(rawPayload)
      if (!parsed.success) {
        const errPayload: SocketErrorPayload = {
          code: 'INVALID_PAYLOAD',
          message: 'Malformed ping payload',
          timestamp: now,
          details: parsed.error.flatten().fieldErrors,
        }
        socket.emit('connection:error', errPayload)
        if (typeof ack === 'function') ack(errPayload)
        return
      }

      const pongPayload: ConnectionPongPayload = {
        clientTime: parsed.data.clientTime,
        serverTime: now,
        receivedAt: now,
      }

      // Zero-database-query pong acknowledgement
      if (typeof ack === 'function') {
        ack(pongPayload)
      } else {
        socket.emit('connection:pong', pongPayload)
      }
    })

    // ── Client -> Server: connection:sync (Clock offset measurement) ────────
    socket.on('connection:sync', (rawPayload: unknown, ack?: (res: ConnectionPongPayload | SocketErrorPayload) => void) => {
      connectionManager.touch(socket.id)
      const now = Date.now()
      const parsed = connectionSyncSchema.safeParse(rawPayload)
      if (!parsed.success) {
        const errPayload: SocketErrorPayload = {
          code: 'INVALID_PAYLOAD',
          message: 'Malformed sync payload',
          timestamp: now,
        }
        socket.emit('connection:error', errPayload)
        if (typeof ack === 'function') ack(errPayload)
        return
      }

      const response: ConnectionPongPayload = {
        clientTime: parsed.data.clientTime,
        serverTime: now,
        receivedAt: now,
      }

      if (typeof ack === 'function') {
        ack(response)
      } else {
        socket.emit('connection:sync_response', response)
      }
    })

    // ── Disconnect Cleanup ──────────────────────────────────────────────────
    socket.on('disconnect', () => {
      connectionManager.unregister(socket.id)
    })
  })

  return io
}
