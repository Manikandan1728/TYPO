import { io, type Socket } from 'socket.io-client'
import {
  MULTIPLAYER_PROTOCOL_VERSION,
  type ConnectionLifecycleState,
  type ConnectionPingPayload,
  type ConnectionPongPayload,
  type ConnectionReadyPayload,
  type ConnectionRevokedPayload,
  type SocketErrorCode,
  type SocketErrorPayload,
} from '../types/multiplayerProtocol'
import type {
  RoomSnapshot,
  RoomErrorPayload,
  RaceSettings,
  VehicleAvatarId,
} from '../types/room.types'
import type {
  RaceSnapshot,
  AuthoritativePassage,
  RaceInputOp,
} from '../types/race.types'

export interface LatencySample {
  roundTripMs: number
  clockOffsetMs: number
  measuredAt: number
}

export type ConnectionListener = (state: ConnectionLifecycleState) => void
export type LatencyListener = (sample: LatencySample, smoothedRtt: number) => void
export type ErrorListener = (error: SocketErrorPayload) => void
export type RevocationListener = (payload: ConnectionRevokedPayload) => void
export type RoomSnapshotListener = (snapshot: RoomSnapshot | null) => void
export type RoomClosedListener = (reason: string, message?: string) => void
export type RoomRemovedListener = (reason: string) => void
export type RaceCountdownListener = (data: { snapshot: RaceSnapshot; passage: AuthoritativePassage }) => void
export type RaceSnapshotListener = (snapshot: RaceSnapshot) => void
export type RaceCompletedListener = (data: { raceId: string; standings: unknown }) => void
export type RaceRematchReadyListener = () => void
export type RaceInputAckListener = (data: {
  raceId: string
  acceptedSeq: number
  validatedCursorIndex: number
  isStrictBlocked: boolean
}) => void
export type RacePersistenceStatusListener = (data: {
  raceId: string
  status: 'SAVING' | 'SAVED' | 'RETRYING' | 'FAILED'
  error?: string
  retryCount?: number
}) => void

/**
 * Singleton client service that encapsulates the Socket.IO client instance,
 * bounded latency sampling, exponential reconnection, room lifecycle, and listener lifecycle.
 */
class SocketClientService {
  private socket: Socket | null = null
  private state: ConnectionLifecycleState = 'idle'
  private readyPayload: ConnectionReadyPayload | null = null
  private samples: LatencySample[] = []
  private pingIntervalTimer: ReturnType<typeof setInterval> | null = null
  private connectionListeners = new Set<ConnectionListener>()
  private latencyListeners = new Set<LatencyListener>()
  private errorListeners = new Set<ErrorListener>()
  private revocationListeners = new Set<RevocationListener>()
  private roomSnapshotListeners = new Set<RoomSnapshotListener>()
  private roomClosedListeners = new Set<RoomClosedListener>()
  private roomRemovedListeners = new Set<RoomRemovedListener>()
  private raceCountdownListeners = new Set<RaceCountdownListener>()
  private raceSnapshotListeners = new Set<RaceSnapshotListener>()
  private raceCompletedListeners = new Set<RaceCompletedListener>()
  private raceRematchReadyListeners = new Set<RaceRematchReadyListener>()
  private raceInputAckListeners = new Set<RaceInputAckListener>()
  private racePersistenceStatusListeners = new Set<RacePersistenceStatusListener>()
  private activeRoomSnapshot: RoomSnapshot | null = null
  private activeRaceSnapshot: RaceSnapshot | null = null
  private activePassage: AuthoritativePassage | null = null
  private activeUserId: string | null = null

  /**
   * Returns the current connection lifecycle state.
   */
  getState(): ConnectionLifecycleState {
    return this.state
  }

  /**
   * Returns the handshake ready payload.
   */
  getReadyPayload(): ConnectionReadyPayload | null {
    return this.readyPayload
  }

  /**
   * Returns current active room snapshot.
   */
  getRoomSnapshot(): RoomSnapshot | null {
    return this.activeRoomSnapshot
  }

  /**
   * Returns the underlying Socket instance.
   */
  getRawSocket(): Socket | null {
    return this.socket
  }

  /**
   * Computes the exponentially smoothed round-trip latency.
   */
  getSmoothedRtt(): number {
    if (this.samples.length === 0) return 0
    const recent = this.samples.slice(-5)
    const sum = recent.reduce((acc, s) => acc + s.roundTripMs, 0)
    return Math.round(sum / recent.length)
  }

  /**
   * Returns the estimated clock offset in milliseconds (server - client).
   */
  getEstimatedClockOffset(): number {
    if (this.samples.length === 0) return 0
    const recent = this.samples.slice(-5)
    const sum = recent.reduce((acc, s) => acc + s.clockOffsetMs, 0)
    return Math.round(sum / recent.length)
  }

  /**
   * Establishes a Socket.IO connection using credentials from browser cookies.
   */
  connect(userId: string): Socket {
    // If already connected for this user, reuse existing socket
    if (this.socket && this.activeUserId === userId && (this.state === 'connected' || this.state === 'connecting')) {
      return this.socket
    }

    // If connected under a different user, cleanly disconnect first (account-switching isolation)
    if (this.socket) {
      this.disconnect('ACCOUNT_SWITCH')
    }

    this.activeUserId = userId
    this.setState('connecting')

    this.socket = io({
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
      query: {
        v: MULTIPLAYER_PROTOCOL_VERSION,
      },
    })

    this.socket.on('connect', () => {
      // Waiting for connection:ready from server
    })

    this.socket.on('connection:ready', (data: ConnectionReadyPayload) => {
      this.readyPayload = data
      this.setState('connected')
      this.startPingLoop()
      // Initial clock sync ping
      this.measurePing()
      // Re-request room snapshot if we were in one
      if (this.activeRoomSnapshot) {
        this.requestSnapshot().catch(() => {})
      }
    })

    this.socket.on('connection:revoked', (payload: ConnectionRevokedPayload) => {
      this.notifyRevocation(payload)
      this.setState('disconnected')
      this.stopPingLoop()
      if (this.socket) {
        this.socket.disconnect()
        this.socket = null
      }
    })

    this.socket.on('connection:error', (error: SocketErrorPayload) => {
      this.notifyError(error)
      if (error.code === 'UNAUTHENTICATED' || error.code === 'SESSION_EXPIRED') {
        this.setState('auth_required')
      } else if (error.code === 'DB_UNAVAILABLE') {
        this.setState('server_unavailable')
      }
    })

    this.socket.on('connect_error', (err: Error & { data?: SocketErrorPayload }) => {
      const code = err.data?.code || (err.message.includes('UNAUTHENTICATED') ? 'UNAUTHENTICATED' : 'INTERNAL_ERROR')
      const payload: SocketErrorPayload = err.data || {
        code: code as SocketErrorCode,
        message: err.message,
        timestamp: Date.now(),
      }
      this.notifyError(payload)

      if (code === 'UNAUTHENTICATED') {
        this.setState('auth_required')
      } else if (code === 'DB_UNAVAILABLE') {
        this.setState('server_unavailable')
      } else {
        this.setState('reconnecting')
      }
    })

    this.socket.on('disconnect', (reason) => {
      this.stopPingLoop()
      if (reason === 'io server disconnect' || reason === 'io client disconnect') {
        this.setState('disconnected')
      } else {
        this.setState('reconnecting')
      }
    })

    // ── Room Events ────────────────────────────────────────────────────────────
    this.socket.on('room:snapshot', (snapshot: RoomSnapshot) => {
      this.activeRoomSnapshot = snapshot
      for (const listener of this.roomSnapshotListeners) {
        listener(snapshot)
      }
    })

    this.socket.on('matchmaking:matched', (data: { room: RoomSnapshot }) => {
      if (data && data.room) {
        this.activeRoomSnapshot = data.room
        for (const listener of this.roomSnapshotListeners) {
          listener(data.room)
        }
      }
    })

    this.socket.on('room:closed', (payload?: { reason?: string; message?: string }) => {
      this.activeRoomSnapshot = null
      for (const listener of this.roomSnapshotListeners) {
        listener(null)
      }
      const reason = payload?.reason || 'HOST_CLOSED'
      const message = payload?.message
      for (const listener of this.roomClosedListeners) {
        listener(reason, message)
      }
    })

    this.socket.on('room:removed', ({ reason }: { reason: string }) => {
      this.activeRoomSnapshot = null
      for (const listener of this.roomSnapshotListeners) {
        listener(null)
      }
      for (const listener of this.roomRemovedListeners) {
        listener(reason)
      }
    })

    // ── Race Events ────────────────────────────────────────────────────────────
    this.socket.on('race:countdown', (data: { snapshot: RaceSnapshot; passage: AuthoritativePassage }) => {
      this.activeRaceSnapshot = data.snapshot
      this.activePassage = data.passage
      for (const listener of this.raceCountdownListeners) {
        listener(data)
      }
    })

    this.socket.on('race:started', (data: { raceId: string; passage: AuthoritativePassage }) => {
      this.activePassage = data.passage
      for (const listener of this.raceCountdownListeners) {
        if (this.activeRaceSnapshot) {
          listener({ snapshot: this.activeRaceSnapshot, passage: data.passage })
        }
      }
    })

    this.socket.on('race:snapshot', (snapshot: RaceSnapshot) => {
      this.activeRaceSnapshot = snapshot
      for (const listener of this.raceSnapshotListeners) {
        listener(snapshot)
      }
    })

    this.socket.on('race:completed', (data: { raceId: string; standings: unknown }) => {
      for (const listener of this.raceCompletedListeners) {
        listener(data)
      }
    })

    this.socket.on('race:rematchReady', () => {
      this.activeRaceSnapshot = null
      this.activePassage = null
      for (const listener of this.raceRematchReadyListeners) {
        listener()
      }
    })

    this.socket.on('race:inputAck', (data: {
      raceId: string
      acceptedSeq: number
      validatedCursorIndex: number
      isStrictBlocked: boolean
    }) => {
      for (const listener of this.raceInputAckListeners) {
        listener(data)
      }
    })

    this.socket.on('race:persistenceStatus', (data: {
      raceId: string
      status: 'SAVING' | 'SAVED' | 'RETRYING' | 'FAILED'
      error?: string
      retryCount?: number
    }) => {
      for (const listener of this.racePersistenceStatusListeners) {
        listener(data)
      }
    })

    return this.socket
  }

  // ── Authoritative Race Operations ──────────────────────────────────────────
  async startRace(roomId: string): Promise<RaceSnapshot> {
    if (!this.socket || this.state !== 'connected') {
      throw new Error('Socket not connected to server')
    }
    return new Promise((resolve, reject) => {
      this.socket!.emit(
        'race:start',
        { roomId },
        (response: { success: true; data: RaceSnapshot } | { success: false; error: { message: string } }) => {
          if (!response.success) {
            reject(new Error(response.error.message))
          } else {
            this.activeRaceSnapshot = response.data
            resolve(response.data)
          }
        },
      )
    })
  }

  async sendInputBatch(raceId: string, operations: RaceInputOp[]): Promise<{ acceptedSeq: number; isFinished: boolean }> {
    if (!this.socket || this.state !== 'connected') {
      throw new Error('Socket not connected to server')
    }
    return new Promise((resolve, reject) => {
      this.socket!.emit(
        'race:input',
        { raceId, operations },
        (response: { success: true; data: { acceptedSeq: number; isFinished: boolean } } | { success: false; error: { message: string } }) => {
          if (!response.success) {
            reject(new Error(response.error.message))
          } else {
            resolve(response.data)
          }
        },
      )
    })
  }

  async returnToLobby(): Promise<void> {
    if (!this.socket || this.state !== 'connected') return
    return new Promise((resolve) => {
      this.socket!.emit('race:returnToLobby', () => {
        this.activeRaceSnapshot = null
        this.activePassage = null
        resolve()
      })
    })
  }

  getActiveRaceSnapshot(): RaceSnapshot | null {
    return this.activeRaceSnapshot
  }

  getActivePassage(): AuthoritativePassage | null {
    return this.activePassage
  }

  subscribeRaceCountdown(listener: RaceCountdownListener): () => void {
    this.raceCountdownListeners.add(listener)
    return () => this.raceCountdownListeners.delete(listener)
  }

  subscribeRaceSnapshot(listener: RaceSnapshotListener): () => void {
    this.raceSnapshotListeners.add(listener)
    if (this.activeRaceSnapshot) {
      listener(this.activeRaceSnapshot)
    }
    return () => this.raceSnapshotListeners.delete(listener)
  }

  subscribeRaceCompleted(listener: RaceCompletedListener): () => void {
    this.raceCompletedListeners.add(listener)
    return () => this.raceCompletedListeners.delete(listener)
  }

  subscribeRaceRematchReady(listener: RaceRematchReadyListener): () => void {
    this.raceRematchReadyListeners.add(listener)
    return () => this.raceRematchReadyListeners.delete(listener)
  }

  subscribeRaceInputAck(listener: RaceInputAckListener): () => void {
    this.raceInputAckListeners.add(listener)
    return () => this.raceInputAckListeners.delete(listener)
  }

  subscribeRacePersistenceStatus(listener: RacePersistenceStatusListener): () => void {
    this.racePersistenceStatusListeners.add(listener)
    return () => this.racePersistenceStatusListeners.delete(listener)
  }

  // ── Authoritative Room Operations ──────────────────────────────────────────
  async createRoom(params: {
    name: string
    settings?: Partial<RaceSettings>
    vehicleId?: VehicleAvatarId
  }): Promise<RoomSnapshot> {
    if (!this.socket || this.state !== 'connected') {
      throw new Error('Socket not connected to server')
    }
    const payload = {
      name: params.name,
      vehicleId: params.vehicleId,
      ...(params.settings || {}),
    }
    return new Promise((resolve, reject) => {
      this.socket!.emit(
        'room:create',
        payload,
        (response: { success: true; room: RoomSnapshot } | { success: false; error: RoomErrorPayload }) => {
          if (!response.success) {
            reject(new Error(response.error.message))
          } else {
            this.activeRoomSnapshot = response.room
            for (const listener of this.roomSnapshotListeners) {
              listener(response.room)
            }
            resolve(response.room)
          }
        },
      )
    })
  }

  async joinRoom(code: string, vehicleId?: VehicleAvatarId): Promise<RoomSnapshot> {
    if (!this.socket || this.state !== 'connected') {
      throw new Error('Socket not connected to server')
    }
    return new Promise((resolve, reject) => {
      this.socket!.emit(
        'room:join',
        { code, vehicleId },
        (response: { success: true; room: RoomSnapshot } | { success: false; error: RoomErrorPayload }) => {
          if (!response.success) {
            reject(new Error(response.error.message))
          } else {
            this.activeRoomSnapshot = response.room
            for (const listener of this.roomSnapshotListeners) {
              listener(response.room)
            }
            resolve(response.room)
          }
        },
      )
    })
  }

  async setReady(isReady: boolean): Promise<RoomSnapshot> {
    if (!this.socket || this.state !== 'connected') {
      throw new Error('Socket not connected to server')
    }
    return new Promise((resolve, reject) => {
      this.socket!.emit(
        'room:setReady',
        { isReady },
        (response: { success: true; room: RoomSnapshot } | { success: false; error: RoomErrorPayload }) => {
          if (!response.success) {
            reject(new Error(response.error.message))
          } else {
            this.activeRoomSnapshot = response.room
            resolve(response.room)
          }
        },
      )
    })
  }

  async selectVehicle(vehicleId: VehicleAvatarId): Promise<RoomSnapshot> {
    if (!this.socket || this.state !== 'connected') {
      throw new Error('Socket not connected to server')
    }
    return new Promise((resolve, reject) => {
      this.socket!.emit(
        'room:selectVehicle',
        { vehicleId },
        (response: { success: true; room: RoomSnapshot } | { success: false; error: RoomErrorPayload }) => {
          if (!response.success) {
            reject(new Error(response.error.message))
          } else {
            this.activeRoomSnapshot = response.room
            resolve(response.room)
          }
        },
      )
    })
  }

  async updateSettings(settings: Partial<RaceSettings>): Promise<RoomSnapshot> {
    if (!this.socket || this.state !== 'connected') {
      throw new Error('Socket not connected to server')
    }
    return new Promise((resolve, reject) => {
      this.socket!.emit(
        'room:updateSettings',
        settings,
        (response: { success: true; room: RoomSnapshot } | { success: false; error: RoomErrorPayload }) => {
          if (!response.success) {
            reject(new Error(response.error.message))
          } else {
            this.activeRoomSnapshot = response.room
            resolve(response.room)
          }
        },
      )
    })
  }

  async kickMember(targetUserId: string): Promise<RoomSnapshot> {
    if (!this.socket || this.state !== 'connected') {
      throw new Error('Socket not connected to server')
    }
    return new Promise((resolve, reject) => {
      this.socket!.emit(
        'room:kick',
        { targetUserId },
        (response: { success: true; room: RoomSnapshot } | { success: false; error: RoomErrorPayload }) => {
          if (!response.success) {
            reject(new Error(response.error.message))
          } else {
            this.activeRoomSnapshot = response.room
            resolve(response.room)
          }
        },
      )
    })
  }

  async leaveRoom(): Promise<void> {
    if (!this.socket || this.state !== 'connected') {
      this.activeRoomSnapshot = null
      for (const listener of this.roomSnapshotListeners) {
        listener(null)
      }
      return
    }
    return new Promise((resolve, reject) => {
      this.socket!.emit(
        'room:leave',
        {},
        (response: { success: true } | { success: false; error: RoomErrorPayload }) => {
          this.activeRoomSnapshot = null
          for (const listener of this.roomSnapshotListeners) {
            listener(null)
          }
          if (!response.success) {
            reject(new Error(response.error.message))
          } else {
            resolve()
          }
        },
      )
    })
  }

  async requestSnapshot(): Promise<RoomSnapshot | null> {
    if (!this.socket || this.state !== 'connected') return null
    return new Promise((resolve) => {
      this.socket!.emit(
        'room:requestSnapshot',
        (response: { success: true; room: RoomSnapshot } | { success: false; error: RoomErrorPayload }) => {
          if (response.success) {
            this.activeRoomSnapshot = response.room
            resolve(response.room)
          } else {
            resolve(null)
          }
        },
      )
    })
  }

  /**
   * Measures a single round-trip ping and updates clock offset and latency samples.
   */
  measurePing(): void {
    if (!this.socket || this.state !== 'connected') return

    const clientSendTime = performance.now()
    const wallClockNow = Date.now()

    this.socket.emit(
      'connection:ping',
      {
        clientTime: wallClockNow,
        protocolVersion: MULTIPLAYER_PROTOCOL_VERSION,
      } satisfies ConnectionPingPayload,
      (response: ConnectionPongPayload | SocketErrorPayload) => {
        if ('code' in response) {
          this.notifyError(response)
          return
        }

        const clientReceiveTime = performance.now()
        const rtt = Math.max(1, Math.round(clientReceiveTime - clientSendTime))
        const estimatedServerTimeAtReceive = response.serverTime + rtt / 2
        const clockOffset = Math.round(estimatedServerTimeAtReceive - Date.now())

        const sample: LatencySample = {
          roundTripMs: rtt,
          clockOffsetMs: clockOffset,
          measuredAt: Date.now(),
        }

        // Bounded sample ring (keep last 20)
        this.samples.push(sample)
        if (this.samples.length > 20) {
          this.samples.shift()
        }

        this.notifyLatency(sample, this.getSmoothedRtt())
      },
    )
  }

  private startPingLoop(): void {
    this.stopPingLoop()
    this.pingIntervalTimer = setInterval(() => {
      this.measurePing()
    }, 5000)
  }

  private stopPingLoop(): void {
    if (this.pingIntervalTimer) {
      clearInterval(this.pingIntervalTimer)
      this.pingIntervalTimer = null
    }
  }

  /**
   * Disconnects the socket and cleans up timers.
   */
  disconnect(_reason: string = 'CLIENT_DISCONNECT'): void {
    this.stopPingLoop()
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
    this.activeUserId = null
    this.readyPayload = null
    this.activeRoomSnapshot = null
    this.samples = []
    this.setState('disconnected')
  }

  // ── Listener Subscription ──────────────────────────────────────────────────
  subscribeState(listener: ConnectionListener): () => void {
    this.connectionListeners.add(listener)
    listener(this.state)
    return () => this.connectionListeners.delete(listener)
  }

  subscribeLatency(listener: LatencyListener): () => void {
    this.latencyListeners.add(listener)
    return () => this.latencyListeners.delete(listener)
  }

  subscribeError(listener: ErrorListener): () => void {
    this.errorListeners.add(listener)
    return () => this.errorListeners.delete(listener)
  }

  subscribeRevocation(listener: RevocationListener): () => void {
    this.revocationListeners.add(listener)
    return () => this.revocationListeners.delete(listener)
  }

  subscribeRoomSnapshot(listener: RoomSnapshotListener): () => void {
    this.roomSnapshotListeners.add(listener)
    if (this.activeRoomSnapshot) {
      listener(this.activeRoomSnapshot)
    }
    return () => this.roomSnapshotListeners.delete(listener)
  }

  subscribeRoomClosed(listener: RoomClosedListener): () => void {
    this.roomClosedListeners.add(listener)
    return () => this.roomClosedListeners.delete(listener)
  }

  subscribeRoomRemoved(listener: RoomRemovedListener): () => void {
    this.roomRemovedListeners.add(listener)
    return () => this.roomRemovedListeners.delete(listener)
  }

  private setState(newState: ConnectionLifecycleState): void {
    if (this.state === newState) return
    this.state = newState
    for (const listener of this.connectionListeners) {
      listener(newState)
    }
  }

  private notifyLatency(sample: LatencySample, smoothedRtt: number): void {
    for (const listener of this.latencyListeners) {
      listener(sample, smoothedRtt)
    }
  }

  private notifyError(err: SocketErrorPayload): void {
    for (const listener of this.errorListeners) {
      listener(err)
    }
  }

  private notifyRevocation(payload: ConnectionRevokedPayload): void {
    for (const listener of this.revocationListeners) {
      listener(payload)
    }
  }
}

export const socketClientService = new SocketClientService()
