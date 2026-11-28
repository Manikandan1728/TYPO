import type { Server as HttpServer } from 'http'
import { Server as SocketIOServer, type Socket } from 'socket.io'
import { parse as parseCookie } from 'cookie'
import { db } from '../../../db/databaseStore.js'
import { sessionService } from '../../auth/services/sessionService.js'
import { connectionManager } from './connectionManager.js'
import { roomManager } from '../rooms/roomManager.js'
import { raceManager } from '../races/raceManager.js'
import {
  raceStartSchema,
  raceInputBatchSchema,
  raceRequestSnapshotSchema,
  type RaceSnapshot,
} from '../races/race.types.js'
import {
  roomCreateSchema,
  roomJoinSchema,
  roomUpdateSettingsSchema,
  roomSetReadySchema,
  roomSelectVehicleSchema,
  roomKickMemberSchema,
  type RoomSnapshot,
} from '../rooms/room.types.js'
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

export function isAllowedOrigin(origin?: string): boolean {
  if (!origin) return true
  if (ALLOWED_ORIGINS.includes(origin)) return true
  if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) return true
  return false
}

export interface SocketServerOptions {
  pingInterval?: number
  pingTimeout?: number
  maxPayloadBytes?: number
}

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
    maxHttpBufferSize: options.maxPayloadBytes ?? 64 * 1024,
    pingInterval: options.pingInterval ?? 25000,
    pingTimeout: options.pingTimeout ?? 20000,
    connectTimeout: 10000,
  })

  // Helper to broadcast room snapshot to room channel
  const _broadcastRoomSnapshot = (snapshot: RoomSnapshot) => {
    io.to(`room:${snapshot.id}`).emit('room:snapshot', snapshot)
  }

  // ── Authentication Handshake Middleware ─────────────────────────────────────
  io.use(async (socket: Socket, next) => {
    try {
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

      if (new Date(sessionWithUser.expiresAt) < new Date()) {
        const error = new Error('SESSION_EXPIRED: Session has expired')
        ;(error as unknown as { data: SocketErrorPayload }).data = {
          code: 'SESSION_EXPIRED',
          message: 'Session has expired. Please log in again.',
          timestamp: Date.now(),
        }
        return next(error)
      }

      if (sessionWithUser.user.accountStatus !== 'ACTIVE') {
        const error = new Error('ACCOUNT_DEACTIVATED: User account is inactive')
        ;(error as unknown as { data: SocketErrorPayload }).data = {
          code: 'ACCOUNT_DEACTIVATED',
          message: 'Account is deactivated or deleted.',
          timestamp: Date.now(),
        }
        return next(error)
      }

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

      const profile = await db.findProfileByUserId(sessionWithUser.userId)
      const username = profile?.username || sessionWithUser.user.email.split('@')[0]
      const displayName = profile?.displayName || username
      const avatar = profile?.avatar || 'apex-predator'

      socket.data.user = {
        id: sessionWithUser.userId,
        email: sessionWithUser.user.email,
        username,
        displayName,
        avatar,
      }
      socket.data.session = {
        id: sessionWithUser.id,
        tokenHash: sessionWithUser.tokenHash,
        expiresAt: new Date(sessionWithUser.expiresAt).getTime(),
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

    // Broadcast helpers
    const broadcastRoomSnapshot = (snapshot: RoomSnapshot) => {
      io.to(`room:${snapshot.id}`).emit('room:snapshot', snapshot)
    }

    const broadcastRaceSnapshot = (snapshot: RaceSnapshot) => {
      io.to(`room:${snapshot.roomId}`).emit('race:snapshot', snapshot)
    }

    socket.emit('connection:ready', {
      socketId: socket.id,
      userId: user.id,
      username: user.username,
      displayName: user.displayName || user.username,
      serverTime: Date.now(),
      protocolVersion,
    } satisfies ConnectionReadyPayload)

    // Reattach to existing room channel if player is currently in a room
    const existingRoom = roomManager.getRoomForUser(user.id)
    if (existingRoom) {
      socket.join(`room:${existingRoom.id}`)
      socket.emit('room:snapshot', existingRoom)
    }

    // Reattach to existing active race if player is currently racing
    const reconnectedRace = raceManager.handlePlayerReconnect(user.id)
    if (reconnectedRace) {
      broadcastRaceSnapshot(reconnectedRace)
      const racePassage = raceManager.getPassageForRace(reconnectedRace.raceId)
      socket.emit('race:snapshot', reconnectedRace)
      if (racePassage) {
        socket.emit('race:started', { raceId: reconnectedRace.raceId, passage: racePassage })
      }
    }

    // ── Phase 6.1 Hardening: Active Session Expiration Check ─────────────────
    // Validates that an ongoing socket does not stay connected past session.expiresAt
    const timeUntilExpiry = session.expiresAt - Date.now()
    let expiryTimer: NodeJS.Timeout | null = null
    if (timeUntilExpiry > 0) {
      expiryTimer = setTimeout(() => {
        socket.emit('connection:revoked', {
          reason: 'SESSION_REVOKED',
          message: 'Session has expired.',
          timestamp: Date.now(),
        })
        socket.disconnect(true)
      }, timeUntilExpiry)
    } else {
      socket.disconnect(true)
      return
    }

    // ── Ping & Latency Telemetry ────────────────────────────────────────────
    let pingCount = 0
    let windowStart = Date.now()

    socket.on('connection:ping', (rawPayload: unknown, ack?: (res: ConnectionPongPayload | SocketErrorPayload) => void) => {
      connectionManager.touch(socket.id)
      const now = Date.now()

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

      if (typeof ack === 'function') {
        ack(pongPayload)
      } else {
        socket.emit('connection:pong', pongPayload)
      }
    })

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

    // ── Phase 6.2 Room Handlers ─────────────────────────────────────────────

    // room:create
    socket.on('room:create', (rawPayload: unknown, ack?: (res: { success: boolean; room?: RoomSnapshot; data?: RoomSnapshot; error?: unknown }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = roomCreateSchema.safeParse(rawPayload || {})
      if (!parsed.success) {
        const err = { code: 'INVALID_PAYLOAD', message: 'Invalid room configuration', details: parsed.error.flatten().fieldErrors }
        socket.emit('room:error', err)
        if (typeof ack === 'function') ack({ success: false, error: err })
        return
      }

      const result = roomManager.createRoom(
        { id: user.id, username: user.username, displayName: user.displayName, avatar: user.avatar },
        socket.id,
        parsed.data,
      )

      if (!result.success) {
        socket.emit('room:error', result.error)
        if (typeof ack === 'function') ack({ success: false, error: result.error })
        return
      }

      socket.join(`room:${result.data.id}`)
      socket.emit('room:snapshot', result.data)
      if (typeof ack === 'function') ack({ success: true, room: result.data, data: result.data })
    })

    // room:join
    socket.on('room:join', async (rawPayload: unknown, ack?: (res: { success: boolean; room?: RoomSnapshot; data?: RoomSnapshot; error?: unknown }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = roomJoinSchema.safeParse(rawPayload)
      if (!parsed.success) {
        const err = { code: 'INVALID_PAYLOAD', message: 'Room code must be 6 characters.', details: parsed.error.flatten().fieldErrors }
        socket.emit('room:error', err)
        if (typeof ack === 'function') ack({ success: false, error: err })
        return
      }

      // Check social blocking in both directions asynchronously
      const isBlockedFn = async (targetId: string): Promise<boolean> => {
        try {
          const isBlocked = await db.isBlocked(user.id, targetId)
          const isBlockedBy = await db.isBlocked(targetId, user.id)
          return isBlocked || isBlockedBy
        } catch {
          return false
        }
      }

      const roomByCode = roomManager.getRoomByCode(parsed.data.code)
      if (roomByCode) {
        for (const m of roomByCode.members) {
          if (await isBlockedFn(m.id)) {
            const err = { code: 'USER_BLOCKED', message: 'Cannot join room due to privacy settings.' }
            socket.emit('room:error', err)
            if (typeof ack === 'function') ack({ success: false, error: err })
            return
          }
        }
      }

      const result = roomManager.joinRoom(
        { id: user.id, username: user.username, displayName: user.displayName, avatar: user.avatar },
        socket.id,
        parsed.data.code,
        parsed.data.vehicleId,
      )

      if (!result.success) {
        socket.emit('room:error', result.error)
        if (typeof ack === 'function') ack({ success: false, error: result.error })
        return
      }

      socket.join(`room:${result.data.id}`)
      broadcastRoomSnapshot(result.data)
      if (typeof ack === 'function') ack({ success: true, room: result.data, data: result.data })
    })

    // room:setReady
    socket.on('room:setReady', (rawPayload: unknown, ack?: (res: { success: boolean; room?: RoomSnapshot; data?: RoomSnapshot; error?: unknown }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = roomSetReadySchema.safeParse(rawPayload)
      if (!parsed.success) {
        const err = { code: 'INVALID_PAYLOAD', message: 'Malformed ready status' }
        if (typeof ack === 'function') ack({ success: false, error: err })
        return
      }

      const result = roomManager.setReady(user.id, parsed.data.isReady)
      if (!result.success) {
        socket.emit('room:error', result.error)
        if (typeof ack === 'function') ack({ success: false, error: result.error })
        return
      }

      broadcastRoomSnapshot(result.data)
      if (typeof ack === 'function') ack({ success: true, room: result.data, data: result.data })
    })

    // room:selectVehicle
    socket.on('room:selectVehicle', (rawPayload: unknown, ack?: (res: { success: boolean; room?: RoomSnapshot; data?: RoomSnapshot; error?: unknown }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = roomSelectVehicleSchema.safeParse(rawPayload)
      if (!parsed.success) {
        const err = { code: 'INVALID_PAYLOAD', message: 'Invalid vehicle selection' }
        if (typeof ack === 'function') ack({ success: false, error: err })
        return
      }

      const result = roomManager.selectVehicle(user.id, parsed.data.vehicleId)
      if (!result.success) {
        socket.emit('room:error', result.error)
        if (typeof ack === 'function') ack({ success: false, error: result.error })
        return
      }

      broadcastRoomSnapshot(result.data)
      if (typeof ack === 'function') ack({ success: true, room: result.data, data: result.data })
    })

    // room:updateSettings
    socket.on('room:updateSettings', (rawPayload: unknown, ack?: (res: { success: boolean; room?: RoomSnapshot; data?: RoomSnapshot; error?: unknown }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = roomUpdateSettingsSchema.safeParse(rawPayload)
      if (!parsed.success) {
        const err = { code: 'INVALID_PAYLOAD', message: 'Invalid settings format', details: parsed.error.flatten().fieldErrors }
        socket.emit('room:error', err)
        if (typeof ack === 'function') ack({ success: false, error: err })
        return
      }

      const result = roomManager.updateSettings(user.id, parsed.data)
      if (!result.success) {
        socket.emit('room:error', result.error)
        if (typeof ack === 'function') ack({ success: false, error: result.error })
        return
      }

      broadcastRoomSnapshot(result.data)
      if (typeof ack === 'function') ack({ success: true, room: result.data, data: result.data })
    })

    // room:kick
    socket.on('room:kick', (rawPayload: unknown, ack?: (res: { success: boolean; error?: unknown }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = roomKickMemberSchema.safeParse(rawPayload)
      if (!parsed.success) {
        const err = { code: 'INVALID_PAYLOAD', message: 'Target user ID is required' }
        if (typeof ack === 'function') ack({ success: false, error: err })
        return
      }

      const result = roomManager.kickMember(user.id, parsed.data.targetUserId)
      if (!result.success) {
        socket.emit('room:error', result.error)
        if (typeof ack === 'function') ack({ success: false, error: result.error })
        return
      }

      if (result.data.kickedSocketId) {
        const targetSocket = io.sockets.sockets.get(result.data.kickedSocketId)
        if (targetSocket) {
          targetSocket.leave(`room:${result.data.snapshot.id}`)
          targetSocket.emit('room:removed', { reason: 'KICKED_BY_HOST', message: 'You were removed by the host.' })
        }
      }

      broadcastRoomSnapshot(result.data.snapshot)
      if (typeof ack === 'function') ack({ success: true })
    })

    // room:leave
    socket.on('room:leave', (_rawPayload: unknown, ack?: (res: { success: boolean }) => void) => {
      connectionManager.touch(socket.id)
      const currentRoom = roomManager.getRoomForUser(user.id)
      if (!currentRoom) {
        if (typeof ack === 'function') ack({ success: true })
        return
      }

      socket.leave(`room:${currentRoom.id}`)
      const result = roomManager.leaveRoom(user.id)
      if (result.success && result.data.snapshot) {
        broadcastRoomSnapshot(result.data.snapshot)
      } else if (result.success && result.data.closed) {
        const race = raceManager.getRaceByRoomId(currentRoom.id)
        if (race) {
          const cancelledSnap = raceManager.cancelRace(race.id, 'HOST_LEFT_ROOM')
          if (cancelledSnap) broadcastRaceSnapshot(cancelledSnap)
        }
        io.to(`room:${currentRoom.id}`).emit('room:closed', { message: 'Room was closed.' })
      }

      if (typeof ack === 'function') ack({ success: true })
    })

    // room:requestSnapshot
    socket.on('room:requestSnapshot', (_rawPayload: unknown, ack?: (res: { success: boolean; data?: RoomSnapshot }) => void) => {
      connectionManager.touch(socket.id)
      const currentRoom = roomManager.getRoomForUser(user.id)
      if (typeof ack === 'function') {
        ack({ success: !!currentRoom, data: currentRoom || undefined })
      } else if (currentRoom) {
        socket.emit('room:snapshot', currentRoom)
      }
    })

    // ── Phase 6.3 Race Handlers ─────────────────────────────────────────────

    // race:start
    socket.on('race:start', (rawPayload: unknown, ack?: (res: { success: boolean; data?: RaceSnapshot; error?: unknown }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = raceStartSchema.safeParse(rawPayload)
      if (!parsed.success) {
        const err = { code: 'INVALID_PAYLOAD', message: 'Invalid race start parameters' }
        socket.emit('race:error', err)
        if (typeof ack === 'function') ack({ success: false, error: err })
        return
      }

      const room = roomManager.getInternalRoom(parsed.data.roomId)
      if (!room) {
        const err = { code: 'ROOM_NOT_FOUND', message: 'Room not found.' }
        socket.emit('race:error', err)
        if (typeof ack === 'function') ack({ success: false, error: err })
        return
      }

      const result = raceManager.startRace(
        room,
        user.id,
        (raceId, snapshot) => {
          // Broadcast countdown transition -> racing
          broadcastRaceSnapshot(snapshot)
          const passage = raceManager.getPassageForRace(raceId)
          if (passage) {
            io.to(`room:${room.id}`).emit('race:started', { raceId, passage })
          }
        },
        (_raceId, snapshot) => {
          // Broadcast deadline expiration
          broadcastRaceSnapshot(snapshot)
          io.to(`room:${room.id}`).emit('race:completed', {
            raceId: snapshot.raceId,
            standings: snapshot.players,
          })
        },
      )

      if (!result.success) {
        socket.emit('race:error', result.error)
        if (typeof ack === 'function') ack({ success: false, error: result.error })
        return
      }

      // Broadcast countdown state & passage to room
      const passage = raceManager.getPassageForRace(result.data.raceId)
      io.to(`room:${room.id}`).emit('race:countdown', {
        snapshot: result.data,
        passage,
      })

      if (typeof ack === 'function') {
        ack({ success: true, data: result.data })
      }
    })

    // race:input
    socket.on('race:input', (rawPayload: unknown, ack?: (res: { success: boolean; data?: { acceptedSeq: number; isFinished: boolean }; error?: unknown }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = raceInputBatchSchema.safeParse(rawPayload)
      if (!parsed.success) {
        const err = { code: 'INVALID_PAYLOAD', message: 'Invalid input batch format', details: parsed.error.flatten().fieldErrors }
        socket.emit('race:error', err)
        if (typeof ack === 'function') ack({ success: false, error: err })
        return
      }

      const result = raceManager.processInputBatch(
        parsed.data.raceId,
        user.id,
        parsed.data.operations,
      )

      if (!result.success) {
        socket.emit('race:error', result.error)
        if (typeof ack === 'function') ack({ success: false, error: result.error })
        return
      }

      // Broadcast updated snapshot to all competitors
      broadcastRaceSnapshot(result.data.snapshot)

      // Notify if player just finished
      if (result.data.isFinished) {
        io.to(`room:${result.data.snapshot.roomId}`).emit('race:playerFinished', {
          raceId: parsed.data.raceId,
          userId: user.id,
        })
      }

      // Notify if all racers finished
      if (result.data.allFinished) {
        io.to(`room:${result.data.snapshot.roomId}`).emit('race:completed', {
          raceId: parsed.data.raceId,
          standings: result.data.snapshot.players,
        })
      }

      if (typeof ack === 'function') {
        ack({
          success: true,
          data: {
            acceptedSeq: result.data.acceptedSeq,
            isFinished: result.data.isFinished,
          },
        })
      }
    })

    // race:requestSnapshot
    socket.on('race:requestSnapshot', (rawPayload: unknown, ack?: (res: { success: boolean; data?: RaceSnapshot }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = raceRequestSnapshotSchema.safeParse(rawPayload)
      if (!parsed.success) {
        if (typeof ack === 'function') ack({ success: false })
        return
      }

      const snapshot = raceManager.getSnapshot(parsed.data.raceId)
      if (typeof ack === 'function') {
        ack({ success: !!snapshot, data: snapshot || undefined })
      } else if (snapshot) {
        socket.emit('race:snapshot', snapshot)
      }
    })

    // race:returnToLobby (Rematch transition)
    socket.on('race:returnToLobby', (rawPayload: unknown, ack?: (res: { success: boolean }) => void) => {
      connectionManager.touch(socket.id)
      const room = roomManager.getRoomForUser(user.id)
      if (room) {
        // Reset room readiness
        for (const m of room.members) {
          roomManager.setReady(m.id, false)
        }
        raceManager.resetRoomRace(room.id)
        const updatedRoom = roomManager.getRoomById(room.id)
        if (updatedRoom) {
          broadcastRoomSnapshot(updatedRoom)
          io.to(`room:${room.id}`).emit('race:rematchReady')
        }
      }
      if (typeof ack === 'function') ack({ success: true })
    })

    // ── Disconnect Cleanup ──────────────────────────────────────────────────
    socket.on('disconnect', () => {
      if (expiryTimer) clearTimeout(expiryTimer)
      connectionManager.unregister(socket.id)

      // Grace period disconnect handling
      const updatedSnapshot = roomManager.handleSocketDisconnect(socket.id, user.id, (roomId, expiredSnapshot) => {
        if (expiredSnapshot) {
          io.to(`room:${roomId}`).emit('room:snapshot', expiredSnapshot)
        } else {
          io.to(`room:${roomId}`).emit('room:closed', { message: 'Room closed after host disconnect.' })
        }
      })

      if (updatedSnapshot) {
        broadcastRoomSnapshot(updatedSnapshot)
      }

      // Handle race disconnect
      const updatedRaceSnapshot = raceManager.handlePlayerDisconnect(user.id)
      if (updatedRaceSnapshot) {
        broadcastRaceSnapshot(updatedRaceSnapshot)
      }
    })
  })

  return io
}
