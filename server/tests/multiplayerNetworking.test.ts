import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import http from 'http'
import { io as Client } from 'socket.io-client'
import { app } from '../src/app.js'
import { createSocketServer } from '../src/modules/multiplayer/services/socketServer.js'
import { connectionManager } from '../src/modules/multiplayer/services/connectionManager.js'
import { db } from '../src/db/databaseStore.js'
import { sessionService } from '../src/modules/auth/services/sessionService.js'
import { passwordService } from '../src/modules/auth/services/passwordService.js'
import type {
  ConnectionReadyPayload,
  ConnectionPongPayload,
  ConnectionRevokedPayload,
  SocketErrorPayload,
} from '../src/modules/multiplayer/types/multiplayerProtocol.js'

describe('Socket.IO Real-Time Multiplayer Networking Integration Suite', () => {
  let httpServer: http.Server
  let port: number
  let serverUrl: string
  let testUserA: { id: string; email: string; username: string }
  let testUserB: { id: string; email: string; username: string }
  let sessionTokenA: string
  let sessionIdA: string
  let sessionTokenB: string
  let _sessionIdB: string

  beforeAll(async () => {
    // 1. Create HTTP server and attach Socket.IO
    httpServer = http.createServer(app)
    createSocketServer(httpServer)
    await new Promise<void>((resolve) => {
      httpServer.listen(0, '127.0.0.1', () => {
        const addr = httpServer.address() as { port: number }
        port = addr.port
        serverUrl = `http://127.0.0.1:${port}`
        resolve()
      })
    })

    // 2. Create two test users in database
    const passHash = await passwordService.hashPassword('PassphraseForMultiplayer123!')
    const emailA = `multia_${Date.now()}@wordpace.test`
    const userA = await db.createUser({
      email: emailA,
      username: `racer_a_${Date.now().toString().slice(-4)}`,
      displayName: 'Racer Alpha',
      passwordHash: passHash,
    })
    testUserA = { id: userA.user.id, email: userA.user.email, username: userA.profile.username }

    const emailB = `multib_${Date.now()}@wordpace.test`
    const userB = await db.createUser({
      email: emailB,
      username: `racer_b_${Date.now().toString().slice(-4)}`,
      displayName: 'Racer Beta',
      passwordHash: passHash,
    })
    testUserB = { id: userB.user.id, email: userB.user.email, username: userB.profile.username }

    // 3. Create active sessions for User A and User B
    const sA = await sessionService.createSession(testUserA.id)
    sessionTokenA = sA.token
    sessionIdA = sA.session.id

    const sB = await sessionService.createSession(testUserB.id)
    sessionTokenB = sB.token
    _sessionIdB = sB.session.id
  }, 20000)

  afterAll(async () => {
    connectionManager.shutdown()
    await new Promise<void>((resolve) => {
      httpServer.close(() => resolve())
    })
    if (testUserA?.id) await db.deleteUser(testUserA.id)
    if (testUserB?.id) await db.deleteUser(testUserB.id)
  }, 20000)

  it('1. rejects unauthenticated socket connection when cookie is missing', async () => {
    const socket = Client(serverUrl, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: false,
    })

    const error = await new Promise<Error & { data?: SocketErrorPayload }>((resolve) => {
      socket.on('connect_error', (err) => resolve(err))
    })

    expect(error.message).toContain('UNAUTHENTICATED')
    socket.close()
  })

  it('2. rejects connection when session token is invalid', async () => {
    const socket = Client(serverUrl, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: false,
      extraHeaders: {
        cookie: `${sessionService.SESSION_COOKIE_NAME}=invalid_token_1234567890abcdef`,
      },
    })

    const error = await new Promise<Error & { data?: SocketErrorPayload }>((resolve) => {
      socket.on('connect_error', (err) => resolve(err))
    })

    expect(error.message).toContain('UNAUTHENTICATED')
    socket.close()
  })

  it('3. rejects connection when origin header is unauthorized', async () => {
    const socket = Client(serverUrl, {
      transports: ['polling'],
      autoConnect: true,
      reconnection: false,
      extraHeaders: {
        origin: 'http://malicious-racing-site.com',
        cookie: `${sessionService.SESSION_COOKIE_NAME}=${sessionTokenA}`,
      },
    })

    const error = await new Promise<Error & { data?: SocketErrorPayload }>((resolve) => {
      socket.on('connect_error', (err) => resolve(err))
    })

    expect(error.message).toMatch(/INVALID_ORIGIN|xhr poll error|websocket error/)
    socket.close()
  })

  it('4. successfully establishes authenticated connection for User A and receives connection:ready', async () => {
    const socket = Client(serverUrl, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: false,
      extraHeaders: {
        cookie: `${sessionService.SESSION_COOKIE_NAME}=${sessionTokenA}`,
      },
    })

    const readyData = await new Promise<ConnectionReadyPayload>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out waiting for ready')), 5000)
      socket.on('connection:ready', (data) => {
        clearTimeout(timer)
        resolve(data)
      })
    })

    expect(readyData.userId).toBe(testUserA.id)
    expect(readyData.username).toBe(testUserA.username)
    expect(readyData.socketId).toBe(socket.id)
    expect(connectionManager.activeConnectionCount).toBeGreaterThanOrEqual(1)
    expect(connectionManager.getUserSocketIds(testUserA.id)).toContain(socket.id)

    socket.close()
  })

  it('5. allows simultaneous connections from User A and User B', async () => {
    const socketA = Client(serverUrl, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: false,
      extraHeaders: {
        cookie: `${sessionService.SESSION_COOKIE_NAME}=${sessionTokenA}`,
      },
    })

    const socketB = Client(serverUrl, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: false,
      extraHeaders: {
        cookie: `${sessionService.SESSION_COOKIE_NAME}=${sessionTokenB}`,
      },
    })

    const [readyA, readyB] = await Promise.all([
      new Promise<ConnectionReadyPayload>((res) => socketA.on('connection:ready', res)),
      new Promise<ConnectionReadyPayload>((res) => socketB.on('connection:ready', res)),
    ])

    expect(readyA.userId).toBe(testUserA.id)
    expect(readyB.userId).toBe(testUserB.id)
    expect(connectionManager.activeUserCount).toBeGreaterThanOrEqual(2)

    socketA.close()
    socketB.close()
  })

  it('6. measures real ping round-trip acknowledgement without querying database', async () => {
    const socket = Client(serverUrl, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: false,
      extraHeaders: {
        cookie: `${sessionService.SESSION_COOKIE_NAME}=${sessionTokenA}`,
      },
    })

    await new Promise<void>((resolve) => socket.on('connection:ready', () => resolve()))

    const clientSend = Date.now()
    const pong = await new Promise<ConnectionPongPayload>((resolve) => {
      socket.emit('connection:ping', { clientTime: clientSend }, (res: ConnectionPongPayload) => {
        resolve(res)
      })
    })

    expect(pong.clientTime).toBe(clientSend)
    expect(pong.serverTime).toBeGreaterThanOrEqual(clientSend - 1000)
    expect(pong.receivedAt).toBeGreaterThan(0)

    socket.close()
  })

  it('7. throttles aggressive ping requests via rate limiter', async () => {
    const socket = Client(serverUrl, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: false,
      extraHeaders: {
        cookie: `${sessionService.SESSION_COOKIE_NAME}=${sessionTokenA}`,
      },
    })

    await new Promise<void>((resolve) => socket.on('connection:ready', () => resolve()))

    // Fire 65 pings rapidly
    let rateLimited = false
    for (let i = 0; i < 65; i++) {
      socket.emit('connection:ping', { clientTime: Date.now() }, (res: ConnectionPongPayload | SocketErrorPayload) => {
        if ('code' in res && res.code === 'RATE_LIMITED') {
          rateLimited = true
        }
      })
    }

    await new Promise((r) => setTimeout(r, 200))
    expect(rateLimited).toBe(true)

    socket.close()
  })

  it('8. disconnects only the revoked session when session is revoked by ID', async () => {
    // Create second session for User A
    const sA2 = await sessionService.createSession(testUserA.id)

    const socketSession1 = Client(serverUrl, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: false,
      extraHeaders: {
        cookie: `${sessionService.SESSION_COOKIE_NAME}=${sessionTokenA}`,
      },
    })

    const socketSession2 = Client(serverUrl, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: false,
      extraHeaders: {
        cookie: `${sessionService.SESSION_COOKIE_NAME}=${sA2.token}`,
      },
    })

    await Promise.all([
      new Promise<void>((res) => socketSession1.on('connection:ready', () => res())),
      new Promise<void>((res) => socketSession2.on('connection:ready', () => res())),
    ])

    // Revoke session 1
    const revokedPromise = new Promise<ConnectionRevokedPayload>((resolve) => {
      socketSession1.on('connection:revoked', resolve)
    })

    connectionManager.disconnectSession(sessionIdA, 'SESSION_REVOKED', 'Session revoked.')

    const revokedPayload = await revokedPromise
    expect(revokedPayload.reason).toBe('SESSION_REVOKED')
    expect(socketSession1.connected).toBe(false)
    // socketSession2 remains connected
    expect(socketSession2.connected).toBe(true)

    socketSession1.close()
    socketSession2.close()
  })

  it('9. disconnects all user sockets when user account is deleted or password reset', async () => {
    const socketA = Client(serverUrl, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: false,
      extraHeaders: {
        cookie: `${sessionService.SESSION_COOKIE_NAME}=${sessionTokenA}`,
      },
    })

    await new Promise<void>((res) => socketA.on('connection:ready', () => res()))

    const userRevokedPromise = new Promise<ConnectionRevokedPayload>((resolve) => {
      socketA.on('connection:revoked', resolve)
    })

    connectionManager.disconnectUser(testUserA.id, 'ACCOUNT_DELETED', 'Account deleted.')
    const payload = await userRevokedPromise
    expect(payload.reason).toBe('ACCOUNT_DELETED')
    expect(socketA.connected).toBe(false)

    socketA.close()
  })

  it('10. handles socket disconnect and cleans up ConnectionManager maps', async () => {
    const socket = Client(serverUrl, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: false,
      extraHeaders: {
        cookie: `${sessionService.SESSION_COOKIE_NAME}=${sessionTokenB}`,
      },
    })

    await new Promise<void>((res) => socket.on('connection:ready', () => res()))
    const socketId = socket.id!
    expect(connectionManager.getContext(socketId)).toBeDefined()

    socket.disconnect()
    await new Promise((r) => setTimeout(r, 100))

    expect(connectionManager.getContext(socketId)).toBeUndefined()
  })
})
