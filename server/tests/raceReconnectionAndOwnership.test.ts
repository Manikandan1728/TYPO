import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { RaceManager } from '../src/modules/multiplayer/races/raceManager.js'
import type { InternalRoom } from '../src/modules/multiplayer/rooms/roomManager.js'

describe('Race Reconnection & Multi-Tab Ownership Suite', () => {
  let raceManager: RaceManager
  let mockRoom: InternalRoom

  beforeEach(() => {
    vi.useFakeTimers()
    raceManager = new RaceManager()
    mockRoom = {
      id: 'room-1',
      code: 'RACE01',
      name: 'Grand Prix 1',
      hostId: 'user-host',
      type: 'private',
      state: 'ready',
      version: 1,
      settings: {
        category: 'general',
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
            avatar: 'avatar-1',
            vehicleId: 'apex-gt',
            isHost: true,
            isReady: true,
            isConnected: true,
            joinedAt: Date.now(),
            primarySocketId: 'sock-host-1',
            disconnectedAt: null,
          },
        ],
        [
          'user-guest',
          {
            id: 'user-guest',
            username: 'guest',
            displayName: 'Guest',
            avatar: 'avatar-2',
            vehicleId: 'phantom-r',
            isHost: false,
            isReady: true,
            isConnected: true,
            joinedAt: Date.now(),
            primarySocketId: 'sock-guest-1',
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
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('1. launches race and enforces single active tab socket lock', () => {
    const startRes = raceManager.startRace(mockRoom, 'user-host')
    expect(startRes.success).toBe(true)
    if (!startRes.success) throw new Error('Failed to start race')

    // Fast-forward past 3s countdown
    vi.advanceTimersByTime(3100)

    // Primary socket input should succeed
    const primaryInput = raceManager.processInputBatch(
      startRes.data.raceId,
      'user-guest',
      [{ sequenceNumber: 0, opType: 'char', character: 'a' }],
      Date.now(),
      'sock-guest-1', // Correct primary socket
    )
    expect(primaryInput.success).toBe(true)

    // Secondary tab or foreign socket should be rejected
    const secondaryInput = raceManager.processInputBatch(
      startRes.data.raceId,
      'user-guest',
      [{ sequenceNumber: 1, opType: 'char', character: 'b' }],
      Date.now(),
      'sock-guest-tab-2', // Conflicting socket
    )
    expect(secondaryInput.success).toBe(false)
    if (!secondaryInput.success) {
      expect(secondaryInput.error.code).toBe('SECONDARY_TAB_BLOCKED')
    }
  })

  it('2. provides 30-second disconnect grace period before declaring racer DNF', () => {
    const startRes = raceManager.startRace(mockRoom, 'user-host')
    expect(startRes.success).toBe(true)
    if (!startRes.success) throw new Error('Failed to start race')
    vi.advanceTimersByTime(3100)

    let graceExpiredFired = false
    // User disconnects
    raceManager.handlePlayerDisconnect('user-guest', (_raceId, _snap) => {
      graceExpiredFired = true
    })

    const snap1 = raceManager.getSnapshot(startRes.data.raceId)
    const guestPlayer1 = snap1?.players.find((p) => p.id === 'user-guest')
    expect(guestPlayer1?.isConnected).toBe(false)
    expect(guestPlayer1?.isDNF).toBe(false)

    // Advance 15 seconds: still within grace period
    vi.advanceTimersByTime(15000)
    expect(graceExpiredFired).toBe(false)

    // Advance remaining 16 seconds (total > 30s): grace expired, player marked DNF
    vi.advanceTimersByTime(16000)
    expect(graceExpiredFired).toBe(true)

    const snap2 = raceManager.getSnapshot(startRes.data.raceId)
    const guestPlayer2 = snap2?.players.find((p) => p.id === 'user-guest')
    expect(guestPlayer2?.isDNF).toBe(true)
    expect(guestPlayer2?.disqualifiedReason).toBe('DISCONNECTED_GRACE_EXPIRED')
  })

  it('3. reconnecting within 30s cancels DNF timer and updates socket lock', () => {
    const startRes = raceManager.startRace(mockRoom, 'user-host')
    expect(startRes.success).toBe(true)
    if (!startRes.success) throw new Error('Failed to start race')
    vi.advanceTimersByTime(3100)

    let graceExpiredFired = false
    raceManager.handlePlayerDisconnect('user-guest', () => {
      graceExpiredFired = true
    })

    // Advance 10 seconds
    vi.advanceTimersByTime(10000)

    // Racer reconnects with new socket ID
    const reconnectedSnap = raceManager.handlePlayerReconnect('user-guest', 'sock-guest-reconnected')
    expect(reconnectedSnap).not.toBeNull()

    // Advance past 30 seconds
    vi.advanceTimersByTime(25000)
    expect(graceExpiredFired).toBe(false) // Did NOT declare DNF!

    const finalSnap = raceManager.getSnapshot(startRes.data.raceId)
    const guestPlayer = finalSnap?.players.find((p) => p.id === 'user-guest')
    expect(guestPlayer?.isConnected).toBe(true)
    expect(guestPlayer?.isDNF).toBe(false)

    // Can now type with new socket
    const inputRes = raceManager.processInputBatch(
      startRes.data.raceId,
      'user-guest',
      [{ sequenceNumber: 0, opType: 'char', character: 'a' }],
      Date.now(),
      'sock-guest-reconnected',
    )
    expect(inputRes.success).toBe(true)

    // Stale old socket cannot modify active participant after reconnect
    const staleRes = raceManager.processInputBatch(
      startRes.data.raceId,
      'user-guest',
      [{ sequenceNumber: 1, opType: 'char', character: 'b' }],
      Date.now(),
      'sock-guest-1',
    )
    expect(staleRes.success).toBe(false)
    if (!staleRes.success) {
      expect(staleRes.error.code).toBe('SECONDARY_TAB_BLOCKED')
    }
  })

  it('4. preserves strict error barrier across reconnect and blocks unauthorized second tab', () => {
    const startRes = raceManager.startRace(mockRoom, 'user-host')
    expect(startRes.success).toBe(true)
    if (!startRes.success) throw new Error('Failed to start race')
    vi.advanceTimersByTime(3100)

    const passage = raceManager.getPassageForRace(startRes.data.raceId)!
    const wrongChar = passage.text[0] === 'x' ? 'y' : 'x'

    // Trigger strict error barrier
    const errRes = raceManager.processInputBatch(
      startRes.data.raceId,
      'user-guest',
      [{ sequenceNumber: 1, opType: 'char', character: wrongChar }],
      Date.now(),
      'sock-guest-1',
    )
    expect(errRes.success).toBe(true)
    if (errRes.success) {
      const p = errRes.data.snapshot.players.find((pl) => pl.id === 'user-guest')!
      expect(p.isStrictBlocked).toBe(true)
      expect(p.validatedCursorIndex).toBe(0)
    }

    // Disconnect and reconnect while barrier is active
    raceManager.handlePlayerDisconnect('user-guest')
    vi.advanceTimersByTime(5000)
    const reconSnap = raceManager.handlePlayerReconnect('user-guest', 'sock-guest-2')
    expect(reconSnap?.players.find((pl) => pl.id === 'user-guest')?.isStrictBlocked).toBe(true)

    // Unauthorized second tab cannot steal active race ownership
    const thiefRes = raceManager.processInputBatch(
      startRes.data.raceId,
      'user-guest',
      [{ sequenceNumber: 2, opType: 'backspace' }],
      Date.now(),
      'sock-guest-unauthorized-tab',
    )
    expect(thiefRes.success).toBe(false)
    if (!thiefRes.success) {
      expect(thiefRes.error.code).toBe('SECONDARY_TAB_BLOCKED')
    }

    // Correct char while still blocked does not advance
    const blockedCharRes = raceManager.processInputBatch(
      startRes.data.raceId,
      'user-guest',
      [{ sequenceNumber: 2, opType: 'char', character: passage.text[0] }],
      Date.now(),
      'sock-guest-2',
    )
    expect(blockedCharRes.success).toBe(true)
    if (blockedCharRes.success) {
      const p = blockedCharRes.data.snapshot.players.find((pl) => pl.id === 'user-guest')!
      expect(p.isStrictBlocked).toBe(true)
      expect(p.validatedCursorIndex).toBe(0)
    }

    // Backspace clears barrier, then valid char advances
    const clearAndAdvance = raceManager.processInputBatch(
      startRes.data.raceId,
      'user-guest',
      [
        { sequenceNumber: 3, opType: 'backspace' },
        { sequenceNumber: 4, opType: 'char', character: passage.text[0] },
      ],
      Date.now(),
      'sock-guest-2',
    )
    expect(clearAndAdvance.success).toBe(true)
    if (clearAndAdvance.success) {
      const p = clearAndAdvance.data.snapshot.players.find((pl) => pl.id === 'user-guest')!
      expect(p.isStrictBlocked).toBe(false)
      expect(p.validatedCursorIndex).toBe(1)
    }
  })
})
