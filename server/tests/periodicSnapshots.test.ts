import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { RaceManager } from '../src/modules/multiplayer/races/raceManager.js'
import type { InternalRoom } from '../src/modules/multiplayer/rooms/roomManager.js'

function createMockRoom(): InternalRoom {
  return {
    id: 'room-periodic-1',
    code: 'PER001',
    name: 'Periodic Snapshot GP',
    hostId: 'user-host',
    type: 'private',
    state: 'ready',
    version: 1,
    settings: {
      category: 'technology',
      length: 'short',
      difficulty: 'medium',
      maxPlayers: 4,
    },
    members: new Map([
      [
        'user-host',
        {
          id: 'user-host',
          username: 'host',
          displayName: 'Host',
          avatar: 'apex-gt',
          vehicleId: 'apex-gt',
          isHost: true,
          isReady: true,
          isConnected: true,
          joinedAt: Date.now(),
          primarySocketId: 'sock-host',
          disconnectedAt: null,
        },
      ],
      [
        'user-guest',
        {
          id: 'user-guest',
          username: 'guest',
          displayName: 'Guest',
          avatar: 'phantom-r',
          vehicleId: 'phantom-r',
          isHost: false,
          isReady: true,
          isConnected: true,
          joinedAt: Date.now(),
          primarySocketId: 'sock-guest',
          disconnectedAt: null,
        },
      ],
    ]),
    kickedUserIds: new Set(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    reconnectTimers: new Map(),
    idleTimer: null,
  }
}

describe('Authoritative 10Hz Periodic Snapshot Lifecycle Suite', () => {
  let raceManager: RaceManager
  let room: InternalRoom

  beforeEach(() => {
    vi.useFakeTimers()
    raceManager = new RaceManager()
    room = createMockRoom()
  })

  afterEach(() => {
    raceManager.shutdown()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('1. emits 10Hz periodic snapshots without typing and keeps versions monotonic', () => {
    const startRes = raceManager.startRace(room, 'user-host')
    expect(startRes.success).toBe(true)
    if (!startRes.success) throw new Error('Failed to start race')
    const raceId = startRes.data.raceId

    // Advance past 3s countdown
    vi.advanceTimersByTime(3100)

    const versions: number[] = []
    const started = raceManager.startPeriodicBroadcast(raceId, (snap) => {
      versions.push(snap.version)
    }, 100)
    expect(started).toBe(true)

    // Calling startPeriodicBroadcast again must NOT create a second timer
    raceManager.startPeriodicBroadcast(raceId, (snap) => {
      versions.push(snap.version)
    }, 100)

    // Advance 1000ms with zero typing inputs -> expect exactly 10 ticks
    vi.advanceTimersByTime(1000)
    expect(versions.length).toBe(10)
    for (let i = 1; i < versions.length; i++) {
      expect(versions[i]).toBeGreaterThan(versions[i - 1])
    }
  })

  it('2. reconnection does not create duplicate timers and completion clears timer + freezes standings', () => {
    const startRes = raceManager.startRace(room, 'user-host')
    expect(startRes.success).toBe(true)
    if (!startRes.success) throw new Error('Failed to start race')
    const raceId = startRes.data.raceId
    vi.advanceTimersByTime(3100)

    let tickCount = 0
    raceManager.startPeriodicBroadcast(raceId, () => { tickCount++ }, 100)

    raceManager.handlePlayerDisconnect('user-guest')
    vi.advanceTimersByTime(500)
    raceManager.handlePlayerReconnect('user-guest', 'sock-guest-2')
    vi.advanceTimersByTime(500)

    // Total 1000ms = 10 ticks (no duplicate timer)
    expect(tickCount).toBe(10)

    const result1 = raceManager.completeRace(raceId)
    expect(result1).not.toBeNull()
    const countAtCompletion = tickCount

    // Advance 2000ms after completion -> zero additional ticks
    vi.advanceTimersByTime(2000)
    expect(tickCount).toBe(countAtCompletion)

    // Subsequent completeRace call returns identical immutable standings
    const result2 = raceManager.completeRace(raceId)
    expect(result2).toEqual(result1)
  })

  it('3. cancelRace, resetRoomRace (rematch), and shutdown all clear periodic timers', () => {
    const startRes = raceManager.startRace(room, 'user-host')
    if (!startRes.success) throw new Error('Failed to start race')
    const raceId = startRes.data.raceId
    vi.advanceTimersByTime(3100)

    let ticks = 0
    raceManager.startPeriodicBroadcast(raceId, () => { ticks++ }, 100)
    vi.advanceTimersByTime(300)
    expect(ticks).toBe(3)

    raceManager.cancelRace(raceId, 'TEST_CANCEL')
    vi.advanceTimersByTime(1000)
    expect(ticks).toBe(3)

    // Rematch test
    raceManager.resetRoomRace(room.id)
    const startRes2 = raceManager.startRace(room, 'user-host')
    if (!startRes2.success) throw new Error('Failed to start rematch race')
    const raceId2 = startRes2.data.raceId
    vi.advanceTimersByTime(3100)

    let ticks2 = 0
    raceManager.startPeriodicBroadcast(raceId2, () => { ticks2++ }, 100)
    vi.advanceTimersByTime(200)
    expect(ticks2).toBe(2)

    raceManager.shutdown()
    vi.advanceTimersByTime(1000)
    expect(ticks2).toBe(2)
  })
})
