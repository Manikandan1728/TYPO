import type { Socket } from 'socket.io'
import type { ConnectionRevokedPayload } from '../types/multiplayerProtocol.js'

export interface AuthenticatedSocketContext {
  socketId: string
  userId: string
  sessionId: string
  tokenHash: string
  username: string
  displayName: string
  connectedAt: number
  lastActivityAt: number
  protocolVersion: string
}

/**
 * Manages active real-time socket connections in-memory for the authoritative server process.
 * Tracks connections per socket, per user, and per session with lifecycle hooks for immediate
 * session revocation without continuous database polling.
 */
class ConnectionManager {
  // socketId -> AuthenticatedSocketContext
  private sockets = new Map<string, AuthenticatedSocketContext>()
  // socketId -> Socket instance
  private socketInstances = new Map<string, Socket>()
  // userId -> Set<socketId>
  private userSockets = new Map<string, Set<string>>()
  // sessionId -> Set<socketId>
  private sessionSockets = new Map<string, Set<string>>()

  /**
   * Registers a freshly authenticated socket.
   */
  register(socket: Socket, context: AuthenticatedSocketContext): void {
    this.sockets.set(socket.id, context)
    this.socketInstances.set(socket.id, socket)

    // Index by user
    if (!this.userSockets.has(context.userId)) {
      this.userSockets.set(context.userId, new Set())
    }
    this.userSockets.get(context.userId)!.add(socket.id)

    // Index by session
    if (!this.sessionSockets.has(context.sessionId)) {
      this.sessionSockets.set(context.sessionId, new Set())
    }
    this.sessionSockets.get(context.sessionId)!.add(socket.id)
  }

  /**
   * Updates the last observed timestamp for a connected socket.
   */
  touch(socketId: string): void {
    const ctx = this.sockets.get(socketId)
    if (ctx) {
      ctx.lastActivityAt = Date.now()
    }
  }

  /**
   * Unregisters a socket upon disconnection.
   */
  unregister(socketId: string): AuthenticatedSocketContext | null {
    const ctx = this.sockets.get(socketId)
    if (!ctx) return null

    this.sockets.delete(socketId)
    this.socketInstances.delete(socketId)

    const userSet = this.userSockets.get(ctx.userId)
    if (userSet) {
      userSet.delete(socketId)
      if (userSet.size === 0) {
        this.userSockets.delete(ctx.userId)
      }
    }

    const sessionSet = this.sessionSockets.get(ctx.sessionId)
    if (sessionSet) {
      sessionSet.delete(socketId)
      if (sessionSet.size === 0) {
        this.sessionSockets.delete(ctx.sessionId)
      }
    }

    return ctx
  }

  /**
   * Gets context by socketId.
   */
  getContext(socketId: string): AuthenticatedSocketContext | undefined {
    return this.sockets.get(socketId)
  }

  /**
   * Gets all active socket IDs for a given user.
   */
  getUserSocketIds(userId: string): string[] {
    const set = this.userSockets.get(userId)
    return set ? Array.from(set) : []
  }

  /**
   * Checks whether a user has at least one active connected socket.
   */
  isUserConnected(userId: string): boolean {
    const set = this.userSockets.get(userId)
    return Boolean(set && set.size > 0)
  }

  /**
   * Gets all active socket contexts for a user.
   */
  getSocketsForUser(userId: string): AuthenticatedSocketContext[] {
    const socketIds = this.getUserSocketIds(userId)
    const contexts: AuthenticatedSocketContext[] = []
    for (const sid of socketIds) {
      const ctx = this.sockets.get(sid)
      if (ctx) contexts.push(ctx)
    }
    return contexts
  }

  /**
   * Retrieves Socket instance by socketId.
   */
  getSocketInstance(socketId: string): Socket | undefined {
    return this.socketInstances.get(socketId)
  }

  /**
   * Gets all active socket IDs for a given session.
   */
  getSessionSocketIds(sessionId: string): string[] {
    const set = this.sessionSockets.get(sessionId)
    return set ? Array.from(set) : []
  }

  /**
   * Disconnects all sockets linked to a specific session (e.g. single logout or session revocation).
   */
  disconnectSession(sessionId: string, reason: ConnectionRevokedPayload['reason'], message: string): number {
    const socketIds = this.getSessionSocketIds(sessionId)
    for (const socketId of socketIds) {
      const socket = this.socketInstances.get(socketId)
      if (socket) {
        socket.emit('connection:revoked', {
          reason,
          message,
          timestamp: Date.now(),
        } satisfies ConnectionRevokedPayload)
        socket.disconnect(true)
      }
      this.unregister(socketId)
    }
    return socketIds.length
  }

  /**
   * Disconnects all sockets belonging to a user (e.g. logout all devices, account deleted, password changed).
   */
  disconnectUser(userId: string, reason: ConnectionRevokedPayload['reason'], message: string): number {
    const socketIds = this.getUserSocketIds(userId)
    for (const socketId of socketIds) {
      const socket = this.socketInstances.get(socketId)
      if (socket) {
        socket.emit('connection:revoked', {
          reason,
          message,
          timestamp: Date.now(),
        } satisfies ConnectionRevokedPayload)
        socket.disconnect(true)
      }
      this.unregister(socketId)
    }
    return socketIds.length
  }

  /**
   * Total number of connected sockets across the server.
   */
  get activeConnectionCount(): number {
    return this.sockets.size
  }

  /**
   * Total number of distinct authenticated users connected.
   */
  get activeUserCount(): number {
    return this.userSockets.size
  }

  /**
   * Graceful server shutdown: cleanly disconnects all connected sockets.
   */
  shutdown(): void {
    for (const [socketId, socket] of this.socketInstances) {
      socket.emit('connection:error', {
        code: 'INTERNAL_ERROR',
        message: 'Server is shutting down.',
        timestamp: Date.now(),
      })
      socket.disconnect(true)
      this.unregister(socketId)
    }
  }

  /**
   * Clears all internal memory maps (used for unit test resets).
   */
  clear(): void {
    this.sockets.clear()
    this.socketInstances.clear()
    this.userSockets.clear()
    this.sessionSockets.clear()
  }
}

export const connectionManager = new ConnectionManager()
