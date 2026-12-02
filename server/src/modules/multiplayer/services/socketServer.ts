import type { Server as HttpServer } from 'http'
import { Server as SocketIOServer, type Socket } from 'socket.io'
import { parse as parseCookie } from 'cookie'
import { z } from 'zod'
import { db, type SessionRecord, type UserRecord } from '../../../db/databaseStore.js'
import { sessionService } from '../../auth/services/sessionService.js'
import { connectionManager } from './connectionManager.js'
import { roomManager } from '../rooms/roomManager.js'
import { raceManager } from '../races/raceManager.js'
import { RacePersistenceService } from './racePersistenceService.js'
import { presenceManager } from '../social/presenceManager.js'
import { raceInvitationManager } from '../social/raceInvitationManager.js'
import { notificationManager } from '../social/notificationManager.js'
import { MatchmakingManager } from '../matchmaking/matchmakingManager.js'
import { SkillEstimator } from '../matchmaking/skillEstimator.js'
import {
  presenceUpdateActivitySchema,
  invitationSendSchema,
  matchmakingJoinSchema,
  matchmakingRespondOfferSchema,
  notificationMarkReadSchema,
} from '../types/multiplayerProtocol.js'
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
import { isTrustedRequestOrigin } from '../../../utils/originPolicy.js'
import {
  connectionPingSchema,
  connectionSyncSchema,
  MULTIPLAYER_PROTOCOL_VERSION,
  type SocketErrorPayload,
  type ConnectionReadyPayload,
  type ConnectionPongPayload,
} from '../types/multiplayerProtocol.js'

export function isAllowedOrigin(
  origin?: string,
  host?: string | string[],
  forwardedProto?: string | string[],
): boolean {
  return isTrustedRequestOrigin({ origin, host, forwardedProto })
}

export interface SocketServerOptions {
  pingInterval?: number
  pingTimeout?: number
  maxPayloadBytes?: number
}

export function createSocketServer(httpServer: HttpServer, options: SocketServerOptions = {}) {
  const io = new SocketIOServer(httpServer, {
    cors: (req, callback) => {
      const origin = req.headers.origin
      const trusted = isTrustedRequestOrigin({
        origin,
        host: req.headers.host,
        forwardedProto: req.headers['x-forwarded-proto'],
      })
      if (trusted && origin) {
        callback(null, {
          origin: true,
          credentials: true,
          methods: ['GET', 'POST'],
        })
      } else {
        callback(null, { origin: false })
      }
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

  const skillEstimator = new SkillEstimator(db)
  const matchmakingManager = new MatchmakingManager(db)

  const evaluateMatchmakingQueue = async () => {
    try {
      const candidateGroups = await matchmakingManager.findMatchCandidates()
      for (const group of candidateGroups) {
        const offer = matchmakingManager.createMatchOffer(group, (expiredOfferId, expiredOffer) => {
          for (const p of expiredOffer.participants.values()) {
            io.to(`user:${p.userId}`).emit('matchmaking:cancelled', { reason: 'OFFER_EXPIRED' })
          }
          matchmakingManager.dissolveOffer(expiredOfferId)
        })

        // Broadcast offer to each participant
        for (const candidate of group) {
          io.to(`user:${candidate.userId}`).emit('matchmaking:offer', offer)
        }
      }
    } catch {
      // safe no-op on transient errors
    }
  }

  // Periodic matchmaking evaluation loop
  const matchmakingInterval = setInterval(evaluateMatchmakingQueue, 3000)
  io.engine.on('close', () => {
    clearInterval(matchmakingInterval)
  })

  // ── Authentication Handshake Middleware ─────────────────────────────────────
  io.use(async (socket: Socket, next) => {
    try {
      const origin = socket.handshake.headers.origin
      if (
        !isAllowedOrigin(
          origin,
          socket.handshake.headers.host,
          socket.handshake.headers['x-forwarded-proto'],
        )
      ) {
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
      let sessionWithUser: (SessionRecord & { user: UserRecord }) | null = null

      // Check modern TYPO session cookie first
      const typoToken = cookies[sessionService.TYPO_SESSION_COOKIE_NAME]
      if (typoToken) {
        try {
          sessionWithUser = await sessionService.validateSessionToken(typoToken)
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
      }

      // Check legacy session cookie if not authenticated yet
      const legacyToken = cookies[sessionService.SESSION_COOKIE_NAME]
      if (!sessionWithUser && legacyToken) {
        try {
          sessionWithUser = await sessionService.validateSessionToken(legacyToken)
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
      }

      if (!sessionWithUser) {
        const error = new Error('UNAUTHENTICATED: Valid session required')
        ;(error as unknown as { data: SocketErrorPayload }).data = {
          code: 'UNAUTHENTICATED',
          message: 'Valid session cookie required for multiplayer.',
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

    // Reject expired sessions before registering socket state
    const timeUntilExpiry = session.expiresAt - Date.now()
    if (timeUntilExpiry <= 0) {
      socket.disconnect(true)
      return
    }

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

    // Initialize user presence profile so friends see online/lobby/racing state
    presenceManager.setUserProfile({
      id: user.id,
      username: user.username,
      displayName: user.displayName || user.username,
      avatar: user.avatar || 'avatar-cyber-lime',
    })

    // Join personal user room for direct invites, notifications, and matchmaking offers
    socket.join(`user:${user.id}`)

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
    const existingRoomMember = existingRoom?.members.find((m) => m.id === user.id)
    const reconnectedRoom =
      existingRoomMember && !existingRoomMember.isConnected
        ? roomManager.handleSocketReconnect(user.id, socket.id)
        : existingRoom
    if (reconnectedRoom) {
      socket.join(`room:${reconnectedRoom.id}`)
      socket.emit('room:snapshot', reconnectedRoom)
      if (existingRoomMember && !existingRoomMember.isConnected) {
        broadcastRoomSnapshot(reconnectedRoom)
      }
    }

    const racePersistenceService = new RacePersistenceService(db)

    // Reattach to existing active race only if player was disconnected
    const existingRace = raceManager.getRaceForUser(user.id)
    const existingRacer = existingRace?.players.get(user.id)
    if (existingRace && existingRacer && !existingRacer.isConnected) {
      const reconnectedRace = raceManager.handlePlayerReconnect(user.id, socket.id)
      if (reconnectedRace) {
        broadcastRaceSnapshot(reconnectedRace)
        const racePassage = raceManager.getPassageForRace(reconnectedRace.raceId)
        socket.emit('race:snapshot', reconnectedRace)
        if (racePassage && (reconnectedRace.state === 'countdown' || reconnectedRace.state === 'racing')) {
          socket.emit('race:started', { raceId: reconnectedRace.raceId, passage: racePassage })
        }
      }
    }

    // ── Phase 6.1 Hardening: Active Session Expiration Check ─────────────────
    const expiryTimer = setTimeout(() => {
      socket.emit('connection:revoked', {
        reason: 'SESSION_REVOKED',
        message: 'Session has expired.',
        timestamp: Date.now(),
      })
      socket.disconnect(true)
    }, timeUntilExpiry)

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

      const raceSnap = raceManager.removePlayerFromRace(parsed.data.targetUserId, 'KICKED_BY_HOST')
      if (raceSnap) broadcastRaceSnapshot(raceSnap)

      broadcastRoomSnapshot(result.data.snapshot)
      if (typeof ack === 'function') ack({ success: true })
    })

    // room:leave
    socket.on('room:leave', (payloadOrAck?: unknown, maybeAck?: (res: { success: boolean }) => void) => {
      const ack = typeof payloadOrAck === 'function' ? (payloadOrAck as (res: { success: boolean }) => void) : maybeAck
      connectionManager.touch(socket.id)
      const currentRoom = roomManager.getRoomForUser(user.id)
      if (!currentRoom) {
        if (typeof ack === 'function') ack({ success: true })
        return
      }

      const wasHost = currentRoom.hostId === user.id
      const result = roomManager.leaveRoom(user.id)

      if (result.success && result.data.closed) {
        const race = raceManager.getRaceByRoomId(currentRoom.id)
        if (race) {
          const cancelledSnap = raceManager.cancelRace(race.id, 'HOST_LEFT_ROOM')
          if (cancelledSnap) broadcastRaceSnapshot(cancelledSnap)
        }

        // Send confirmation to departing host
        socket.emit('room:closed', {
          reason: result.data.reason || 'HOST_CLOSED',
          message: 'Your room has been closed.',
        })

        // Broadcast closure to all other room members
        socket.to(`room:${currentRoom.id}`).emit('room:closed', {
          reason: result.data.reason || 'HOST_CLOSED',
          message: wasHost
            ? 'The host has closed the room. You have been returned to the multiplayer lobby.'
            : 'The room has been closed.',
        })

        // Evict all sockets from this room's channel
        io.in(`room:${currentRoom.id}`).socketsLeave(`room:${currentRoom.id}`)
        socket.leave(`room:${currentRoom.id}`)
      } else if (result.success && result.data.snapshot) {
        const raceSnap = raceManager.removePlayerFromRace(user.id, 'LEFT_ROOM')
        if (raceSnap) broadcastRaceSnapshot(raceSnap)
        socket.leave(`room:${currentRoom.id}`)
        broadcastRoomSnapshot(result.data.snapshot)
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
          // Start authoritative 10Hz (100ms) periodic snapshot broadcast loop
          raceManager.startPeriodicBroadcast(
            raceId,
            (periodicSnap) => {
              broadcastRaceSnapshot(periodicSnap)
            },
            100,
          )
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

    // race:input and race:inputBatch alias
    const handleRaceInput = (rawPayload: unknown, ack?: (res: { success: boolean; data?: unknown; error?: unknown }) => void) => {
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
        Date.now(),
        socket.id,
      )

      if (!result.success) {
        socket.emit('race:error', result.error)
        if (typeof ack === 'function') ack({ success: false, error: result.error })
        return
      }

      // Explicit input acknowledgement to sender
      socket.emit('race:inputAck', {
        raceId: parsed.data.raceId,
        acceptedSeq: result.data.acceptedSeq,
        validatedCursorIndex: result.data.snapshot.players.find(p => p.id === user.id)?.validatedCursorIndex ?? 0,
        isStrictBlocked: result.data.snapshot.players.find(p => p.id === user.id)?.isStrictBlocked ?? false,
      })

      if (typeof ack === 'function') {
        ack({
          success: true,
          data: {
            acceptedSeq: result.data.acceptedSeq,
            isFinished: result.data.isFinished,
            allFinished: result.data.allFinished,
            snapshot: result.data.snapshot,
          },
        })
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

        // Asynchronously persist race result to Neon PostgreSQL with state broadcasts
        const finalResult = raceManager.getRaceById(parsed.data.raceId)?.finalResult
        if (finalResult) {
          io.to(`room:${result.data.snapshot.roomId}`).emit('race:persistenceStatus', {
            raceId: parsed.data.raceId,
            status: 'SAVING',
          })

          const room = roomManager.getInternalRoom(result.data.snapshot.roomId)
          const raceType = room?.type === 'matchmade' ? 'MATCHMADE' : 'PRIVATE_ROOM'
          racePersistenceService.persistRace(finalResult, raceType).then((persisted) => {
            io.to(`room:${result.data.snapshot.roomId}`).emit('race:persistenceStatus', {
              raceId: parsed.data.raceId,
              status: persisted.status,
              error: persisted.error,
              retryCount: persisted.retryCount,
            })
          }).catch((err) => {
            io.to(`room:${result.data.snapshot.roomId}`).emit('race:persistenceStatus', {
              raceId: parsed.data.raceId,
              status: 'FAILED',
              error: err instanceof Error ? err.message : String(err),
            })
          })
        }
      }
    }

    socket.on('race:input', handleRaceInput)
    socket.on('race:inputBatch', handleRaceInput)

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
          io.to(`room:${roomId}`).emit('room:closed', {
            reason: 'HOST_CLOSED',
            message: 'The host disconnected and the room has been closed. You have been returned to the multiplayer lobby.',
          })
          io.in(`room:${roomId}`).socketsLeave(`room:${roomId}`)
        }
      })

      if (updatedSnapshot) {
        broadcastRoomSnapshot(updatedSnapshot)
      }

      // Handle race disconnect with 30s grace period notification only if this was the active race socket
      const activeRace = raceManager.getRaceForUser(user.id)
      const activeRaceSocketId = activeRace?.playerSockets.get(user.id)
      if (!activeRaceSocketId || activeRaceSocketId === socket.id || !connectionManager.isUserConnected(user.id)) {
        const updatedRaceSnapshot = raceManager.handlePlayerDisconnect(user.id, (raceId, snap) => {
          broadcastRaceSnapshot(snap)
          if (snap.state === 'completed') {
            const completed = raceManager.getRaceById(raceId)?.finalResult
            if (completed) {
              io.to(`room:${snap.roomId}`).emit('race:completed', completed)
              const room = roomManager.getInternalRoom(snap.roomId)
              const raceType = room?.type === 'matchmade' ? 'MATCHMADE' : 'PRIVATE_ROOM'
              racePersistenceService.persistRace(completed, raceType).catch(() => {})
            }
          }
        })
        if (updatedRaceSnapshot) {
          broadcastRaceSnapshot(updatedRaceSnapshot)
        }
      }

      // Handle matchmaking cancel if disconnected
      matchmakingManager.cancelQueue(user.id)

      // Broadcast offline presence if no active sockets left
      if (!connectionManager.isUserConnected(user.id)) {
        const presence = presenceManager.getEffectivePresence(user.id, false)
        if (presence) {
          io.emit('presence:changed', presence)
        }
      }
    })

    // ── Presence Events ───────────────────────────────────────────────────────
    socket.on('presence:updateActivity', (rawPayload: unknown, ack?: (res: { success: boolean }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = presenceUpdateActivitySchema.safeParse(rawPayload)
      if (parsed.success) {
        presenceManager.setReportedActivity(user.id, parsed.data.state, parsed.data.customLabel)
        const inRoom = roomManager.getRoomForUser(user.id)
        const inRace = raceManager.getRaceForUser(user.id)
        const roomState = inRace && inRace.state === 'racing' ? 'racing' : inRoom ? 'lobby' : null
        const presence = presenceManager.getEffectivePresence(user.id, true, roomState)
        if (presence) {
          io.emit('presence:changed', presence)
        }
      }
      if (typeof ack === 'function') ack({ success: true })
    })

    socket.on('presence:requestFriends', async (_raw: unknown, ack?: (res: { success: boolean; data?: unknown[] }) => void) => {
      connectionManager.touch(socket.id)
      try {
        const friends = await db.listFriends(user.id)
        const list: unknown[] = []
        for (const f of friends) {
          const isBlocked = await db.isBlocked(user.id, f.userId) || await db.isBlocked(f.userId, user.id)
          if (isBlocked) continue

          const isConn = connectionManager.isUserConnected(f.userId)
          const inRoom = roomManager.getRoomForUser(f.userId)
          const inRace = raceManager.getRaceForUser(f.userId)
          const roomState = inRace && inRace.state === 'racing' ? 'racing' : inRoom ? 'lobby' : null
          const p = presenceManager.getEffectivePresence(f.userId, isConn, roomState)
          if (p) {
            list.push(p)
          } else {
            list.push({
              userId: f.userId,
              username: f.username,
              displayName: f.displayName,
              avatar: f.avatar,
              state: 'offline',
              lastSeenAt: Date.now(),
            })
          }
        }
        if (typeof ack === 'function') ack({ success: true, data: list })
      } catch {
        if (typeof ack === 'function') ack({ success: false })
      }
    })

    // ── Race Invitation Events ──────────────────────────────────────────────
    socket.on('invitation:send', async (rawPayload: unknown, ack?: (res: { success: boolean; data?: unknown; error?: unknown }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = invitationSendSchema.safeParse(rawPayload)
      if (!parsed.success) {
        if (typeof ack === 'function') ack({ success: false, error: { code: 'INVALID_PAYLOAD', message: 'Invalid payload' } })
        return
      }

      const { recipientId } = parsed.data
      const room = roomManager.getRoomForUser(user.id)
      if (!room) {
        if (typeof ack === 'function') ack({ success: false, error: { code: 'NOT_IN_ROOM', message: 'You must be in a room to invite friends.' } })
        return
      }

      if (room.members.length >= room.settings.maxPlayers) {
        if (typeof ack === 'function') ack({ success: false, error: { code: 'ROOM_FULL', message: 'The room is currently full.' } })
        return
      }

      // Check blocking
      const isBlocked = await db.isBlocked(user.id, recipientId) || await db.isBlocked(recipientId, user.id)
      if (isBlocked) {
        if (typeof ack === 'function') ack({ success: false, error: { code: 'INVITATION_NOT_ALLOWED', message: 'Cannot invite this user.' } })
        return
      }

      // Check privacy settings
      const recipientPrivacy = presenceManager.getPrivacy(recipientId)
      if (!recipientPrivacy.allowRaceInvitations || recipientPrivacy.doNotDisturb) {
        if (typeof ack === 'function') ack({ success: false, error: { code: 'RECIPIENT_UNAVAILABLE', message: 'Friend does not accept invitations or is on Do Not Disturb.' } })
        return
      }

      const recipientProfile = await db.findProfileByUserId(recipientId)
      if (!recipientProfile) {
        if (typeof ack === 'function') ack({ success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found.' } })
        return
      }

      const result = raceInvitationManager.createInvitation(
        { id: user.id, username: user.username, displayName: user.displayName, avatar: user.avatar },
        { id: recipientId, username: recipientProfile.username },
        { id: room.id, code: room.code, name: room.name },
        (expiredInv) => {
          io.to(`user:${user.id}`).emit('invitation:updated', expiredInv)
          io.to(`user:${recipientId}`).emit('invitation:updated', expiredInv)
        },
      )

      if (!result.success) {
        if (typeof ack === 'function') ack({ success: false, error: result.error })
        return
      }

      // Push notification & deliver real-time invitation to recipient
      notificationManager.pushNotification(
        recipientId,
        'invitation_received',
        'Race Invitation',
        `${user.displayName} invited you to join a Grand Prix race!`,
        { invitationId: result.data.id, roomCode: room.code },
      )

      io.to(`user:${recipientId}`).emit('invitation:received', result.data)
      io.to(`user:${recipientId}`).emit('notification:received', notificationManager.getNotifications(recipientId)[0])

      if (typeof ack === 'function') ack({ success: true, data: result.data })
    })

    socket.on('invitation:respond', async (rawPayload: unknown, ack?: (res: { success: boolean; data?: unknown; error?: unknown }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = z.object({ invitationId: z.string(), action: z.enum(['accept', 'decline']) }).safeParse(rawPayload)
      if (!parsed.success) {
        if (typeof ack === 'function') ack({ success: false, error: { code: 'INVALID_PAYLOAD', message: 'Invalid payload' } })
        return
      }

      const { invitationId, action } = parsed.data
      const result = raceInvitationManager.respond(invitationId, user.id, action)
      if (!result.success) {
        if (typeof ack === 'function') ack({ success: false, error: result.error })
        return
      }

      // Notify sender
      io.to(`user:${result.data.senderId}`).emit('invitation:updated', result.data)
      io.to(`user:${user.id}`).emit('invitation:updated', result.data)

      if (action === 'accept') {
        notificationManager.pushNotification(
          result.data.senderId,
          'invitation_accepted',
          'Invitation Accepted',
          `${user.displayName} accepted your race invitation!`,
          { invitationId, roomId: result.data.roomId },
        )
      } else {
        notificationManager.pushNotification(
          result.data.senderId,
          'invitation_declined',
          'Invitation Declined',
          `${user.displayName} declined your race invitation.`,
          { invitationId },
        )
      }

      if (typeof ack === 'function') ack({ success: true, data: result.data })
    })

    socket.on('invitation:listPending', (_raw: unknown, ack?: (res: { success: boolean; data: unknown[] }) => void) => {
      connectionManager.touch(socket.id)
      const pending = raceInvitationManager.getPendingForRecipient(user.id)
      if (typeof ack === 'function') ack({ success: true, data: pending })
    })

    // ── Matchmaking Events ──────────────────────────────────────────────────
    socket.on('matchmaking:join', async (rawPayload: unknown, ack?: (res: { success: boolean; data?: unknown; error?: unknown }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = matchmakingJoinSchema.safeParse(rawPayload)
      if (!parsed.success) {
        if (typeof ack === 'function') ack({ success: false, error: { code: 'INVALID_PAYLOAD', message: 'Invalid payload' } })
        return
      }

      if (roomManager.getRoomForUser(user.id)) {
        if (typeof ack === 'function') ack({ success: false, error: { code: 'ALREADY_IN_ROOM', message: 'Leave current room before queueing.' } })
        return
      }

      if (raceManager.getRaceForUser(user.id)) {
        if (typeof ack === 'function') ack({ success: false, error: { code: 'ALREADY_IN_RACE', message: 'Finish active race before queueing.' } })
        return
      }

      const skillEstimate = await skillEstimator.estimateUserSkill(user.id)
      const result = matchmakingManager.joinQueue(
        { id: user.id, username: user.username, displayName: user.displayName, avatar: user.avatar },
        skillEstimate.estimatedWpm,
        skillEstimate.confidence,
        parsed.data,
        socket.id,
      )

      if (!result.success) {
        if (typeof ack === 'function') ack({ success: false, error: result.error })
        return
      }

      if (typeof ack === 'function') ack({ success: true, data: result.data })

      // Trigger matchmaking evaluation loop
      evaluateMatchmakingQueue()
    })

    socket.on('matchmaking:cancel', (_raw: unknown, ack?: (res: { success: boolean }) => void) => {
      connectionManager.touch(socket.id)
      matchmakingManager.cancelQueue(user.id)
      io.to(`user:${user.id}`).emit('matchmaking:status', { state: 'idle' })
      if (typeof ack === 'function') ack({ success: true })
    })

    socket.on('matchmaking:respondOffer', (rawPayload: unknown, ack?: (res: { success: boolean; data?: unknown; error?: unknown }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = matchmakingRespondOfferSchema.safeParse(rawPayload)
      if (!parsed.success) {
        if (typeof ack === 'function') ack({ success: false, error: { code: 'INVALID_PAYLOAD', message: 'Invalid payload' } })
        return
      }

      const { offerId, accepted } = parsed.data
      const res = matchmakingManager.respondToOffer(offerId, user.id, accepted)
      if (!res) {
        if (typeof ack === 'function') ack({ success: false, error: { code: 'MATCH_NOT_FOUND', message: 'Offer not found or expired.' } })
        return
      }

      // Broadcast offer update to all participants
      for (const p of res.offer.participants) {
        io.to(`user:${p.userId}`).emit('matchmaking:offer', res.offer)
      }

      if (res.status === 'declined') {
        // Dissolve offer and notify
        for (const p of res.offer.participants) {
          io.to(`user:${p.userId}`).emit('matchmaking:cancelled', { reason: 'PLAYER_DECLINED' })
        }
        matchmakingManager.dissolveOffer(offerId)
      } else if (res.status === 'all_accepted') {
        // Create matchmade room via RoomManager!
        const offer = matchmakingManager.getOffer(offerId)
        if (offer) {
          const participantList: { id: string; username: string; displayName: string; avatar: string; socketId: string }[] = []
          for (const [pUserId, p] of offer.participants) {
            const userSockets = connectionManager.getSocketsForUser(pUserId)
            const primarySock = userSockets.length > 0 ? userSockets[0].socketId : socket.id
            participantList.push({
              id: p.userId,
              username: p.username,
              displayName: p.displayName,
              avatar: p.avatar,
              socketId: primarySock,
            })
          }

          const roomRes = roomManager.createMatchmadeRoom(participantList, {
            category: 'general',
            length: offer.settings.length,
            difficulty: offer.settings.difficulty,
            maxPlayers: participantList.length,
          })

          if (roomRes.success) {
            matchmakingManager.dissolveOffer(offerId)
            // Join all participants' sockets to room channel and broadcast match success
            for (const p of participantList) {
              const sockets = connectionManager.getSocketsForUser(p.id)
              for (const s of sockets) {
                const sockInstance = connectionManager.getSocketInstance(s.socketId)
                if (sockInstance) sockInstance.join(`room:${roomRes.data.id}`)
              }
              io.to(`user:${p.id}`).emit('matchmaking:matched', { room: roomRes.data })
            }
          }
        }
      }

      if (typeof ack === 'function') ack({ success: true, data: res.offer })
    })

    // ── Notifications Events ────────────────────────────────────────────────
    socket.on('notification:list', (_raw: unknown, ack?: (res: { success: boolean; data: unknown[]; unreadCount: number }) => void) => {
      connectionManager.touch(socket.id)
      const list = notificationManager.getNotifications(user.id)
      const unreadCount = notificationManager.getUnreadCount(user.id)
      if (typeof ack === 'function') ack({ success: true, data: list, unreadCount })
    })

    socket.on('notification:markRead', (rawPayload: unknown, ack?: (res: { success: boolean }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = notificationMarkReadSchema.safeParse(rawPayload)
      if (parsed.success) {
        notificationManager.markRead(user.id, parsed.data.notificationId)
      }
      if (typeof ack === 'function') ack({ success: true })
    })

    socket.on('notification:markAllRead', (_raw: unknown, ack?: (res: { success: boolean }) => void) => {
      connectionManager.touch(socket.id)
      notificationManager.markAllRead(user.id)
      if (typeof ack === 'function') ack({ success: true })
    })

    socket.on('notification:dismiss', (rawPayload: unknown, ack?: (res: { success: boolean }) => void) => {
      connectionManager.touch(socket.id)
      const parsed = notificationMarkReadSchema.safeParse(rawPayload)
      if (parsed.success) {
        notificationManager.dismiss(user.id, parsed.data.notificationId)
      }
      if (typeof ack === 'function') ack({ success: true })
    })
  })

  return io
}
