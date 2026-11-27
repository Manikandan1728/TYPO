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

export interface LatencySample {
  roundTripMs: number
  clockOffsetMs: number
  measuredAt: number
}

export type ConnectionListener = (state: ConnectionLifecycleState) => void
export type LatencyListener = (sample: LatencySample, smoothedRtt: number) => void
export type ErrorListener = (error: SocketErrorPayload) => void
export type RevocationListener = (payload: ConnectionRevokedPayload) => void

/**
 * Singleton client service that encapsulates the Socket.IO client instance,
 * bounded latency sampling, exponential reconnection, and listener lifecycle.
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

    return this.socket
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
