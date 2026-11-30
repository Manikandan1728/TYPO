import crypto from 'crypto'
import { generateRoomCode, normalizeRoomCode } from './roomCodeGenerator.js'
import {
  IDLE_ROOM_LIFETIME_MS,
  RECONNECT_GRACE_PERIOD_MS,
  type RaceSettings,
  type RoomCreateInput,
  type RoomErrorPayload,
  type RoomLifecycleState,
  type RoomMemberPublic,
  type RoomSnapshot,
  type RoomType,
  type RoomUpdateSettingsInput,
  type VehicleAvatarId,
} from './room.types.js'

export interface InternalRoomMember extends RoomMemberPublic {
  primarySocketId: string
  disconnectedAt: number | null
}

export interface InternalRoom {
  id: string
  code: string
  name: string
  hostId: string
  type: RoomType
  state: RoomLifecycleState
  version: number
  settings: RaceSettings
  members: Map<string, InternalRoomMember> // userId -> member
  kickedUserIds: Set<string>
  createdAt: number
  updatedAt: number
  reconnectTimers: Map<string, NodeJS.Timeout> // userId -> timer
  idleTimer: NodeJS.Timeout | null
}

export type RoomManagerResult<T> =
  | { success: true; data: T }
  | { success: false; error: RoomErrorPayload }

export class RoomManager {
  private roomsById = new Map<string, InternalRoom>()
  private roomsByCode = new Map<string, InternalRoom>()
  private userToRoomId = new Map<string, string>() // userId -> roomId

  /**
   * Creates a new private room with creator as the authoritative host.
   */
  createRoom(
    user: { id: string; username: string; displayName: string; avatar: string },
    socketId: string,
    input: RoomCreateInput,
  ): RoomManagerResult<RoomSnapshot> {
    // Check if user is already participating in an active lobby
    if (this.userToRoomId.has(user.id)) {
      return {
        success: false,
        error: { code: 'ALREADY_IN_ROOM', message: 'You are already in an active room.' },
      }
    }

    // Generate unique code with collision safety
    let code = generateRoomCode()
    let attempts = 0
    while (this.roomsByCode.has(code) && attempts < 10) {
      code = generateRoomCode()
      attempts++
    }

    const roomId = crypto.randomUUID()
    const now = Date.now()

    const settings: RaceSettings = {
      category: input.category,
      length: input.length,
      difficulty: input.difficulty,
      maxPlayers: input.maxPlayers,
    }

    const hostMember: InternalRoomMember = {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      avatar: user.avatar,
      vehicleId: input.vehicleId,
      isReady: false,
      isConnected: true,
      isHost: true,
      joinedAt: now,
      primarySocketId: socketId,
      disconnectedAt: null,
    }

    const room: InternalRoom = {
      id: roomId,
      code,
      name: input.name || `${user.displayName}'s Room`,
      hostId: user.id,
      type: 'private',
      state: 'waiting',
      version: 1,
      settings,
      members: new Map([[user.id, hostMember]]),
      kickedUserIds: new Set(),
      createdAt: now,
      updatedAt: now,
      reconnectTimers: new Map(),
      idleTimer: null,
    }

    this.roomsById.set(roomId, room)
    this.roomsByCode.set(code, room)
    this.userToRoomId.set(user.id, roomId)

    this.resetIdleTimer(room)
    return { success: true, data: this.toSnapshot(room) }
  }

  /**
   * Creates an automated matchmade room with all accepted participants pre-populated.
   */
  createMatchmadeRoom(
    participants: { id: string; username: string; displayName: string; avatar: string; socketId: string }[],
    settings: RaceSettings,
  ): RoomManagerResult<RoomSnapshot> {
    if (participants.length < 2) {
      return {
        success: false,
        error: { code: 'INSUFFICIENT_PLAYERS', message: 'At least 2 players are required for a matchmade room.' },
      }
    }

    const host = participants[0]
    let code = generateRoomCode()
    while (this.roomsByCode.has(code)) {
      code = generateRoomCode()
    }
    const roomId = crypto.randomUUID()
    const now = Date.now()

    const members = new Map<string, InternalRoomMember>()
    const defaultLiveries: VehicleAvatarId[] = [
      'apex-gt',
      'phantom-r',
      'vortex-turbo',
      'spectre-s',
      'cyber-sport',
      'midnight-racer',
    ]

    participants.forEach((p, index) => {
      members.set(p.id, {
        id: p.id,
        username: p.username,
        displayName: p.displayName,
        avatar: p.avatar,
        vehicleId: defaultLiveries[index % defaultLiveries.length],
        isReady: false,
        isConnected: true,
        isHost: index === 0,
        joinedAt: now + index,
        primarySocketId: p.socketId,
        disconnectedAt: null,
      })
    })

    const room: InternalRoom = {
      id: roomId,
      code,
      name: `Grand Prix Match #${code}`,
      hostId: host.id,
      type: 'matchmade',
      state: 'waiting',
      version: 1,
      settings: { ...settings, maxPlayers: Math.max(participants.length, settings.maxPlayers) },
      members,
      kickedUserIds: new Set(),
      createdAt: now,
      updatedAt: now,
      reconnectTimers: new Map(),
      idleTimer: null,
    }

    this.roomsById.set(roomId, room)
    this.roomsByCode.set(code, room)
    for (const p of participants) {
      this.userToRoomId.set(p.id, roomId)
    }

    this.resetIdleTimer(room)

    return {
      success: true,
      data: this.toSnapshot(room),
    }
  }

  /**
   * Joins an existing room using normalized room code.
   */
  joinRoom(
    user: { id: string; username: string; displayName: string; avatar: string },
    socketId: string,
    rawCode: string,
    vehicleId: VehicleAvatarId = 'apex-gt',
    isBlockedFn?: (targetUserId: string) => boolean,
  ): RoomManagerResult<RoomSnapshot> {
    const code = normalizeRoomCode(rawCode)
    const room = this.roomsByCode.get(code)

    if (!room || room.state === 'closed') {
      return {
        success: false,
        error: { code: 'ROOM_NOT_FOUND', message: 'Room not found or has been closed.' },
      }
    }

    // Idempotent re-attachment if user is already in this room
    if (room.members.has(user.id)) {
      const member = room.members.get(user.id)!
      member.primarySocketId = socketId
      member.isConnected = true
      member.disconnectedAt = null

      // Clear reconnect grace timer if active
      if (room.reconnectTimers.has(user.id)) {
        clearTimeout(room.reconnectTimers.get(user.id)!)
        room.reconnectTimers.delete(user.id)
      }

      this.userToRoomId.set(user.id, room.id)
      room.version++
      room.updatedAt = Date.now()
      this.recalculateRoomState(room)
      return { success: true, data: this.toSnapshot(room) }
    }

    // Already in a different room
    if (this.userToRoomId.has(user.id)) {
      return {
        success: false,
        error: { code: 'ALREADY_IN_ROOM', message: 'You must leave your current room first.' },
      }
    }

    // Banned/kicked check
    if (room.kickedUserIds.has(user.id)) {
      return {
        success: false,
        error: { code: 'USER_BLOCKED', message: 'You have been removed from this room.' },
      }
    }

    // Capacity check
    if (room.members.size >= room.settings.maxPlayers) {
      return {
        success: false,
        error: { code: 'ROOM_FULL', message: 'This room has reached maximum capacity.' },
      }
    }

    // Social blocking check in both directions
    if (isBlockedFn) {
      for (const mId of room.members.keys()) {
        if (isBlockedFn(mId)) {
          return {
            success: false,
            error: { code: 'USER_BLOCKED', message: 'Cannot join room due to social privacy settings.' },
          }
        }
      }
    }

    const now = Date.now()
    const newMember: InternalRoomMember = {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      avatar: user.avatar,
      vehicleId,
      isReady: false,
      isConnected: true,
      isHost: false,
      joinedAt: now,
      primarySocketId: socketId,
      disconnectedAt: null,
    }

    room.members.set(user.id, newMember)
    this.userToRoomId.set(user.id, room.id)
    room.version++
    room.updatedAt = now
    this.recalculateRoomState(room)
    this.resetIdleTimer(room)

    return { success: true, data: this.toSnapshot(room) }
  }

  /**
   * Sets member ready state.
   */
  setReady(userId: string, isReady: boolean): RoomManagerResult<RoomSnapshot> {
    const roomId = this.userToRoomId.get(userId)
    if (!roomId) {
      return { success: false, error: { code: 'NOT_IN_ROOM', message: 'User is not in any room.' } }
    }
    const room = this.roomsById.get(roomId)
    if (!room) {
      return { success: false, error: { code: 'ROOM_NOT_FOUND', message: 'Room not found.' } }
    }

    const member = room.members.get(userId)
    if (!member || !member.isConnected) {
      return { success: false, error: { code: 'NOT_IN_ROOM', message: 'Member is not connected.' } }
    }

    member.isReady = isReady
    room.version++
    room.updatedAt = Date.now()
    this.recalculateRoomState(room)
    this.resetIdleTimer(room)

    return { success: true, data: this.toSnapshot(room) }
  }

  /**
   * Updates player's vehicle choice.
   */
  selectVehicle(userId: string, vehicleId: VehicleAvatarId): RoomManagerResult<RoomSnapshot> {
    const roomId = this.userToRoomId.get(userId)
    if (!roomId) {
      return { success: false, error: { code: 'NOT_IN_ROOM', message: 'User is not in any room.' } }
    }
    const room = this.roomsById.get(roomId)
    if (!room) {
      return { success: false, error: { code: 'ROOM_NOT_FOUND', message: 'Room not found.' } }
    }

    const member = room.members.get(userId)
    if (!member) {
      return { success: false, error: { code: 'NOT_IN_ROOM', message: 'Member not found.' } }
    }

    member.vehicleId = vehicleId
    room.version++
    room.updatedAt = Date.now()
    return { success: true, data: this.toSnapshot(room) }
  }

  /**
   * Host updates race settings. Resets all members' ready status.
   */
  updateSettings(userId: string, updates: RoomUpdateSettingsInput): RoomManagerResult<RoomSnapshot> {
    const roomId = this.userToRoomId.get(userId)
    if (!roomId) {
      return { success: false, error: { code: 'NOT_IN_ROOM', message: 'User is not in any room.' } }
    }
    const room = this.roomsById.get(roomId)
    if (!room) {
      return { success: false, error: { code: 'ROOM_NOT_FOUND', message: 'Room not found.' } }
    }
    if (room.hostId !== userId) {
      return { success: false, error: { code: 'NOT_HOST', message: 'Only the host can modify room settings.' } }
    }

    if (updates.maxPlayers !== undefined) {
      if (updates.maxPlayers < room.members.size) {
        return {
          success: false,
          error: {
            code: 'INVALID_SETTINGS',
            message: `Cannot reduce max players below current member count (${room.members.size}).`,
          },
        }
      }
      room.settings.maxPlayers = updates.maxPlayers
    }

    if (updates.name) room.name = updates.name
    if (updates.category) room.settings.category = updates.category
    if (updates.length) room.settings.length = updates.length
    if (updates.difficulty) room.settings.difficulty = updates.difficulty

    // Reset readiness when configuration changes
    for (const member of room.members.values()) {
      member.isReady = false
    }

    room.version++
    room.updatedAt = Date.now()
    this.recalculateRoomState(room)
    this.resetIdleTimer(room)

    return { success: true, data: this.toSnapshot(room) }
  }

  /**
   * Host kicks a member.
   */
  kickMember(hostUserId: string, targetUserId: string): RoomManagerResult<{ snapshot: RoomSnapshot; kickedSocketId?: string }> {
    const roomId = this.userToRoomId.get(hostUserId)
    if (!roomId) return { success: false, error: { code: 'NOT_IN_ROOM', message: 'Host not in room.' } }
    const room = this.roomsById.get(roomId)
    if (!room) return { success: false, error: { code: 'ROOM_NOT_FOUND', message: 'Room not found.' } }
    if (room.hostId !== hostUserId) {
      return { success: false, error: { code: 'NOT_HOST', message: 'Only the host can kick players.' } }
    }
    if (hostUserId === targetUserId) {
      return { success: false, error: { code: 'CANNOT_KICK_HOST', message: 'Host cannot kick themselves.' } }
    }

    const member = room.members.get(targetUserId)
    if (!member) {
      return { success: false, error: { code: 'NOT_IN_ROOM', message: 'Target player not in room.' } }
    }

    const kickedSocketId = member.primarySocketId
    room.members.delete(targetUserId)
    this.userToRoomId.delete(targetUserId)
    room.kickedUserIds.add(targetUserId)

    // Clear reconnect timer if any
    if (room.reconnectTimers.has(targetUserId)) {
      clearTimeout(room.reconnectTimers.get(targetUserId)!)
      room.reconnectTimers.delete(targetUserId)
    }

    room.version++
    room.updatedAt = Date.now()
    this.recalculateRoomState(room)

    return { success: true, data: { snapshot: this.toSnapshot(room), kickedSocketId } }
  }

  /**
   * Handles explicit member departure or host departure.
   * In private rooms, host departure atomically closes the entire room for all participants.
   * In matchmade rooms, host departure migrates host authority to the earliest joined member.
   */
  leaveRoom(userId: string): RoomManagerResult<{ snapshot: RoomSnapshot | null; closed: boolean; reason?: string }> {
    const roomId = this.userToRoomId.get(userId)
    if (!roomId) {
      return { success: false, error: { code: 'NOT_IN_ROOM', message: 'User not in any room.' } }
    }
    const room = this.roomsById.get(roomId)
    if (!room) {
      this.userToRoomId.delete(userId)
      return { success: true, data: { snapshot: null, closed: true, reason: 'ROOM_NOT_FOUND' } }
    }

    const isHost = room.hostId === userId

    // If host leaves a private room before the race, close the entire room!
    if (isHost && room.type === 'private') {
      if (room.reconnectTimers.has(userId)) {
        clearTimeout(room.reconnectTimers.get(userId)!)
        room.reconnectTimers.delete(userId)
      }
      room.members.delete(userId)
      this.userToRoomId.delete(userId)
      this.closeRoom(room.id)
      return {
        success: true,
        data: { snapshot: null, closed: true, reason: 'HOST_CLOSED' },
      }
    }

    // Clean up timers
    if (room.reconnectTimers.has(userId)) {
      clearTimeout(room.reconnectTimers.get(userId)!)
      room.reconnectTimers.delete(userId)
    }

    room.members.delete(userId)
    this.userToRoomId.delete(userId)

    // If no members remain, close room immediately
    if (room.members.size === 0) {
      this.closeRoom(room.id)
      return { success: true, data: { snapshot: null, closed: true, reason: 'EMPTY_ROOM' } }
    }

    // If host left in a matchmade room, migrate to earliest connected member
    if (isHost) {
      this.migrateHost(room)
    }

    room.version++
    room.updatedAt = Date.now()
    this.recalculateRoomState(room)

    return { success: true, data: { snapshot: this.toSnapshot(room), closed: false } }
  }

  /**
   * Handles socket disconnect: starts 30s grace period for rejoining before eviction.
   */
  handleSocketDisconnect(
    socketId: string,
    userId: string,
    onGracePeriodExpired?: (roomId: string, snapshot: RoomSnapshot | null) => void,
  ): RoomSnapshot | null {
    const roomId = this.userToRoomId.get(userId)
    if (!roomId) return null
    const room = this.roomsById.get(roomId)
    if (!room) return null

    const member = room.members.get(userId)
    if (!member || member.primarySocketId !== socketId) return null

    member.isConnected = false
    member.isReady = false // Disconnected player cannot be ready
    member.disconnectedAt = Date.now()

    // Start 30s reconnect grace timer
    if (room.reconnectTimers.has(userId)) {
      clearTimeout(room.reconnectTimers.get(userId)!)
    }

    const timer = setTimeout(() => {
      const r = this.roomsById.get(roomId)
      if (r && r.members.has(userId)) {
        const mem = r.members.get(userId)
        if (mem && !mem.isConnected) {
          // Grace period expired, permanently evict
          const leaveResult = this.leaveRoom(userId)
          const isClosed = leaveResult.success ? leaveResult.data.closed : true
          const updated = this.roomsById.get(roomId)
          if (onGracePeriodExpired) {
            onGracePeriodExpired(roomId, updated && !isClosed ? this.toSnapshot(updated) : null)
          }
        }
      }
    }, RECONNECT_GRACE_PERIOD_MS)

    room.reconnectTimers.set(userId, timer)
    room.version++
    room.updatedAt = Date.now()
    this.recalculateRoomState(room)

    return this.toSnapshot(room)
  }

  /**
   * Reattaches a reconnected socket to its existing room and cancels any pending eviction timer.
   */
  handleSocketReconnect(userId: string, newSocketId: string): RoomSnapshot | null {
    const roomId = this.userToRoomId.get(userId)
    if (!roomId) return null
    const room = this.roomsById.get(roomId)
    if (!room || room.state === 'closed') return null

    const member = room.members.get(userId)
    if (!member) return null

    if (room.reconnectTimers.has(userId)) {
      clearTimeout(room.reconnectTimers.get(userId)!)
      room.reconnectTimers.delete(userId)
    }

    member.primarySocketId = newSocketId
    member.isConnected = true
    member.disconnectedAt = null
    room.version++
    room.updatedAt = Date.now()
    this.recalculateRoomState(room)

    return this.toSnapshot(room)
  }

  /**
   * Explicitly closes a room and evicts all remaining members.
   */
  closeRoom(roomId: string): boolean {
    const room = this.roomsById.get(roomId)
    if (!room) return false

    if (room.idleTimer) clearTimeout(room.idleTimer)
    for (const t of room.reconnectTimers.values()) {
      clearTimeout(t)
    }
    room.reconnectTimers.clear()

    for (const memberId of room.members.keys()) {
      this.userToRoomId.delete(memberId)
    }

    this.roomsById.delete(roomId)
    this.roomsByCode.delete(room.code)
    room.state = 'closed'
    return true
  }

  /**
   * Gets snapshot for a user's current room.
   */
  getRoomForUser(userId: string): RoomSnapshot | null {
    const roomId = this.userToRoomId.get(userId)
    if (!roomId) return null
    const room = this.roomsById.get(roomId)
    return room ? this.toSnapshot(room) : null
  }

  /**
   * Gets internal room by ID for server orchestration.
   */
  getInternalRoom(roomId: string): InternalRoom | null {
    return this.roomsById.get(roomId) || null
  }

  /**
   * Gets snapshot by room ID.
   */
  getRoomById(roomId: string): RoomSnapshot | null {
    const room = this.roomsById.get(roomId)
    return room ? this.toSnapshot(room) : null
  }

  /**
   * Gets snapshot by room code.
   */
  getRoomByCode(code: string): RoomSnapshot | null {
    const room = this.roomsByCode.get(normalizeRoomCode(code))
    return room ? this.toSnapshot(room) : null
  }

  /**
   * Gets all active room IDs.
   */
  getAllRoomIds(): string[] {
    return Array.from(this.roomsById.keys())
  }

  /**
   * Migrates host to the earliest-joined connected member.
   */
  private migrateHost(room: InternalRoom): void {
    const sortedMembers = Array.from(room.members.values()).sort((a, b) => a.joinedAt - b.joinedAt)
    const newHost = sortedMembers.find((m) => m.isConnected) || sortedMembers[0]
    if (newHost) {
      room.hostId = newHost.id
      for (const m of room.members.values()) {
        m.isHost = m.id === newHost.id
      }
    }
  }

  /**
   * Recalculates lifecycle state: 'ready' when >= 2 connected members and all connected are ready.
   */
  private recalculateRoomState(room: InternalRoom): void {
    const connected = Array.from(room.members.values()).filter((m) => m.isConnected)
    if (connected.length >= 2 && connected.every((m) => m.isReady)) {
      room.state = 'ready'
    } else {
      room.state = 'waiting'
    }
  }

  private resetIdleTimer(room: InternalRoom): void {
    if (room.idleTimer) clearTimeout(room.idleTimer)
    room.idleTimer = setTimeout(() => {
      this.closeRoom(room.id)
    }, IDLE_ROOM_LIFETIME_MS)
  }

  /**
   * Serializes internal state to safe public snapshot.
   */
  toSnapshot(room: InternalRoom): RoomSnapshot {
    return {
      id: room.id,
      code: room.code,
      name: room.name,
      hostId: room.hostId,
      type: room.type,
      state: room.state,
      version: room.version,
      settings: { ...room.settings },
      members: Array.from(room.members.values()).map((m) => ({
        id: m.id,
        username: m.username,
        displayName: m.displayName,
        avatar: m.avatar,
        vehicleId: m.vehicleId,
        isReady: m.isReady,
        isConnected: m.isConnected,
        isHost: m.isHost,
        joinedAt: m.joinedAt,
      })),
      createdAt: room.createdAt,
      updatedAt: room.updatedAt,
    }
  }

  /**
   * Shuts down all rooms and cleans up timers.
   */
  shutdown(): void {
    for (const room of this.roomsById.values()) {
      if (room.idleTimer) clearTimeout(room.idleTimer)
      for (const t of room.reconnectTimers.values()) {
        clearTimeout(t)
      }
    }
    this.roomsById.clear()
    this.roomsByCode.clear()
    this.userToRoomId.clear()
  }

  /**
   * Resets in-memory state for unit tests.
   */
  clear(): void {
    this.shutdown()
  }
}

export const roomManager = new RoomManager()
