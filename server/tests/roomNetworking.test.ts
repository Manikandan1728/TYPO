import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import http from 'http'
import { io as Client } from 'socket.io-client'
import { app } from '../src/app.js'
import { createSocketServer } from '../src/modules/multiplayer/services/socketServer.js'
import { connectionManager } from '../src/modules/multiplayer/services/connectionManager.js'
import { roomManager } from '../src/modules/multiplayer/rooms/roomManager.js'
import { db } from '../src/db/databaseStore.js'
import { sessionService } from '../src/modules/auth/services/sessionService.js'
import { passwordService } from '../src/modules/auth/services/passwordService.js'
import type { RoomSnapshot } from '../src/modules/multiplayer/rooms/room.types.js'

describe('Socket.IO Multi-Client Room Networking Integration Suite', () => {
  let httpServer: http.Server
  let port: number
  let serverUrl: string

  let userA: { id: string; email: string; token: string }
  let userB: { id: string; email: string; token: string }
  let userC: { id: string; email: string; token: string }

  beforeAll(async () => {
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

    const passHash = await passwordService.hashPassword('SuperPassphrase2026!')

    // Setup 3 users
    const createU = async (prefix: string) => {
      const email = `${prefix}_${Date.now()}@wordpace.test`
      const u = await db.createUser({
        email,
        username: `${prefix}_${Date.now().toString().slice(-4)}`,
        displayName: `${prefix} Driver`,
        passwordHash: passHash,
      })
      const s = await sessionService.createSession(u.user.id)
      return { id: u.user.id, email: u.user.email, token: s.token }
    }

    userA = await createU('rm_a')
    userB = await createU('rm_b')
    userC = await createU('rm_c')
  }, 25000)

  afterAll(async () => {
    connectionManager.shutdown()
    roomManager.shutdown()
    await new Promise<void>((resolve) => {
      httpServer.close(() => resolve())
    })
    if (userA?.id) await db.deleteUser(userA.id)
    if (userB?.id) await db.deleteUser(userB.id)
    if (userC?.id) await db.deleteUser(userC.id)
  }, 20000)

  it('1. User A creates room and receives authoritative snapshot over socket', async () => {
    const socketA = Client(serverUrl, {
      transports: ['websocket'],
      extraHeaders: { cookie: `${sessionService.SESSION_COOKIE_NAME}=${userA.token}` },
    })

    await new Promise<void>((res) => socketA.on('connection:ready', () => res()))

    const snapshot = await new Promise<RoomSnapshot>((resolve) => {
      socketA.emit('room:create', { name: 'Alpha Cup', maxPlayers: 3 }, (res: any) => {
        resolve(res.data)
      })
    })

    expect(snapshot.name).toBe('Alpha Cup')
    expect(snapshot.code.length).toBe(6)
    expect(snapshot.hostId).toBe(userA.id)
    expect(snapshot.members.length).toBe(1)
    expect(snapshot.members[0].isHost).toBe(true)

    socketA.close()
  })

  it(
    '2. User B and User C join using room code and receive synchronized snapshots',
    async () => {
    const socketA = Client(serverUrl, {
      transports: ['websocket'],
      extraHeaders: { cookie: `${sessionService.SESSION_COOKIE_NAME}=${userA.token}` },
    })
    const socketB = Client(serverUrl, {
      transports: ['websocket'],
      extraHeaders: { cookie: `${sessionService.SESSION_COOKIE_NAME}=${userB.token}` },
    })
    const socketC = Client(serverUrl, {
      transports: ['websocket'],
      extraHeaders: { cookie: `${sessionService.SESSION_COOKIE_NAME}=${userC.token}` },
    })

    await Promise.all([
      new Promise<void>((res) => socketA.on('connection:ready', () => res())),
      new Promise<void>((res) => socketB.on('connection:ready', () => res())),
      new Promise<void>((res) => socketC.on('connection:ready', () => res())),
    ])

    // Clean any prior room
    await new Promise((res) => socketA.emit('room:leave', {}, res))
    await new Promise((res) => socketB.emit('room:leave', {}, res))
    await new Promise((res) => socketC.emit('room:leave', {}, res))

    // Host A creates room
    const created = await new Promise<RoomSnapshot>((res) => {
      socketA.emit('room:create', { name: 'Trio Championship', maxPlayers: 3 }, (r: any) => res(r.data))
    })

    // B and C join
    const joinBPromise = new Promise<RoomSnapshot>((res) => {
      socketA.on('room:snapshot', (snap: RoomSnapshot) => {
        if (snap.members.length === 2) res(snap)
      })
    })

    await new Promise((res) => socketB.emit('room:join', { code: created.code, vehicleId: 'phantom-r' }, res))
    const snapAfterB = await joinBPromise
    expect(snapAfterB.members.length).toBe(2)

    const joinCPromise = new Promise<RoomSnapshot>((res) => {
      socketA.on('room:snapshot', (snap: RoomSnapshot) => {
        if (snap.members.length === 3) res(snap)
      })
    })

    await new Promise((res) => socketC.emit('room:join', { code: created.code, vehicleId: 'vortex-turbo' }, res))
    const snapAfterC = await joinCPromise
    expect(snapAfterC.members.length).toBe(3)

    // All players set ready -> room state transitions to 'ready'
    const allReadyPromise = new Promise<RoomSnapshot>((res) => {
      socketC.on('room:snapshot', (snap: RoomSnapshot) => {
        if (snap.state === 'ready') res(snap)
      })
    })

    socketA.emit('room:setReady', { isReady: true })
    socketB.emit('room:setReady', { isReady: true })
    socketC.emit('room:setReady', { isReady: true })

    const finalReadySnap = await allReadyPromise
    expect(finalReadySnap.state).toBe('ready')
    expect(finalReadySnap.members.every((m) => m.isReady)).toBe(true)

    // Host A leaves private room -> entire room closes for all participants
    const hostClosurePromise = new Promise<{ reason: string; message: string }>((res) => {
      socketA.on('room:closed', (payload: any) => res(payload))
    })
    const guestBClosurePromise = new Promise<{ reason: string; message: string }>((res) => {
      socketB.on('room:closed', (payload: any) => res(payload))
    })
    const guestCClosurePromise = new Promise<{ reason: string; message: string }>((res) => {
      socketC.on('room:closed', (payload: any) => res(payload))
    })

    socketA.emit('room:leave', {})

    const [hostClosed, guestBClosed, guestCClosed] = await Promise.all([
      hostClosurePromise,
      guestBClosurePromise,
      guestCClosurePromise,
    ])

    expect(hostClosed.reason).toBe('HOST_CLOSED')
    expect(hostClosed.message).toBe('Your room has been closed.')
    expect(guestBClosed.reason).toBe('HOST_CLOSED')
    expect(guestBClosed.message).toContain('host has closed the room')
    expect(guestCClosed.reason).toBe('HOST_CLOSED')
    expect(guestCClosed.message).toContain('host has closed the room')

    socketA.close()
    socketB.close()
    socketC.close()
  }, 15000)
})
