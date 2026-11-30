import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { RoomManager } from '../src/modules/multiplayer/rooms/roomManager.js'

describe('RoomManager Domain Model & Concurrency Suite', () => {
  let roomManager: RoomManager

  beforeEach(() => {
    roomManager = new RoomManager()
  })

  afterEach(() => {
    roomManager.shutdown()
  })

  it('1. creates private room with host as first member, default settings, and unready state', () => {
    const user = { id: 'usr_host', username: 'host_racer', displayName: 'Host Racer', avatar: 'apex-predator' }
    const result = roomManager.createRoom(user, 'sock_1', {
      name: 'Grand Prix 1',
      maxPlayers: 4,
      category: 'technology',
      length: 'medium',
      difficulty: 'medium',
      vehicleId: 'apex-gt',
    })

    expect(result.success).toBe(true)
    if (!result.success) return

    const snapshot = result.data
    expect(snapshot.name).toBe('Grand Prix 1')
    expect(snapshot.code.length).toBe(6)
    expect(snapshot.state).toBe('waiting')
    expect(snapshot.members.length).toBe(1)
    expect(snapshot.members[0].isHost).toBe(true)
    expect(snapshot.members[0].isReady).toBe(false)
    expect(snapshot.members[0].isConnected).toBe(true)
  })

  it('2. allows player to join using room code and enforces capacity limit', () => {
    const host = { id: 'usr_host', username: 'host_racer', displayName: 'Host Racer', avatar: 'apex-predator' }
    const createRes = roomManager.createRoom(host, 'sock_host', {
      maxPlayers: 2,
      category: 'general',
      length: 'medium',
      difficulty: 'medium',
      vehicleId: 'apex-gt',
    })
    expect(createRes.success).toBe(true)
    const code = (createRes as any).data.code

    // Player 2 joins
    const p2 = { id: 'usr_p2', username: 'racer_two', displayName: 'Racer Two', avatar: 'cyber-sport' }
    const joinRes = roomManager.joinRoom(p2, 'sock_p2', code, 'phantom-r')
    expect(joinRes.success).toBe(true)
    if (!joinRes.success) return
    expect(joinRes.data.members.length).toBe(2)

    // Player 3 joins (should be rejected as ROOM_FULL)
    const p3 = { id: 'usr_p3', username: 'racer_three', displayName: 'Racer Three', avatar: 'vortex-turbo' }
    const fullRes = roomManager.joinRoom(p3, 'sock_p3', code, 'vortex-turbo')
    expect(fullRes.success).toBe(false)
    if (fullRes.success) return
    expect(fullRes.error.code).toBe('ROOM_FULL')
  })

  it('3. transitions room state to "ready" when all connected members are ready (minimum 2)', () => {
    const host = { id: 'usr_host', username: 'host_racer', displayName: 'Host Racer', avatar: 'apex-predator' }
    const p2 = { id: 'usr_p2', username: 'racer_two', displayName: 'Racer Two', avatar: 'cyber-sport' }

    const createRes = roomManager.createRoom(host, 'sock_host', {
      maxPlayers: 4,
      category: 'general',
      length: 'medium',
      difficulty: 'medium',
      vehicleId: 'apex-gt',
    })
    const code = (createRes as any).data.code
    roomManager.joinRoom(p2, 'sock_p2', code, 'phantom-r')

    // Host ready only
    const r1 = roomManager.setReady('usr_host', true)
    expect((r1 as any).data.state).toBe('waiting')

    // P2 ready
    const r2 = roomManager.setReady('usr_p2', true)
    expect((r2 as any).data.state).toBe('ready')

    // Host toggles not ready
    const r3 = roomManager.setReady('usr_host', false)
    expect((r3 as any).data.state).toBe('waiting')
  })

  it('4. resets all members readiness when host updates race settings', () => {
    const host = { id: 'usr_host', username: 'host_racer', displayName: 'Host Racer', avatar: 'apex-predator' }
    const p2 = { id: 'usr_p2', username: 'racer_two', displayName: 'Racer Two', avatar: 'cyber-sport' }
    const createRes = roomManager.createRoom(host, 'sock_host', { maxPlayers: 4, category: 'general', length: 'medium', difficulty: 'medium', vehicleId: 'apex-gt' })
    const code = (createRes as any).data.code
    roomManager.joinRoom(p2, 'sock_p2', code, 'phantom-r')

    roomManager.setReady('usr_host', true)
    roomManager.setReady('usr_p2', true)

    // Non-host attempts settings update (should fail)
    const nonHostUpdate = roomManager.updateSettings('usr_p2', { category: 'philosophy' })
    expect(nonHostUpdate.success).toBe(false)
    if (!nonHostUpdate.success) {
      expect(nonHostUpdate.error.code).toBe('NOT_HOST')
    }

    // Host updates settings
    const updateRes = roomManager.updateSettings('usr_host', { category: 'philosophy', difficulty: 'hard' })
    expect(updateRes.success).toBe(true)
    if (!updateRes.success) return
    expect(updateRes.data.settings.category).toBe('philosophy')
    expect(updateRes.data.members.every((m) => !m.isReady)).toBe(true)
    expect(updateRes.data.state).toBe('waiting')
  })

  it('5. handles vehicle selection and updates member appearance', () => {
    const host = { id: 'usr_host', username: 'host_racer', displayName: 'Host Racer', avatar: 'apex-predator' }
    roomManager.createRoom(host, 'sock_host', { maxPlayers: 4, category: 'general', length: 'medium', difficulty: 'medium', vehicleId: 'apex-gt' })

    const res = roomManager.selectVehicle('usr_host', 'cyber-sport')
    expect(res.success).toBe(true)
    if (!res.success) return
    expect(res.data.members[0].vehicleId).toBe('cyber-sport')
  })

  it('6. closes private room atomically when host departs', () => {
    const host = { id: 'usr_host', username: 'host_racer', displayName: 'Host Racer', avatar: 'apex-predator' }
    const p2 = { id: 'usr_p2', username: 'racer_two', displayName: 'Racer Two', avatar: 'cyber-sport' }
    const p3 = { id: 'usr_p3', username: 'racer_three', displayName: 'Racer Three', avatar: 'phantom-r' }

    const createRes = roomManager.createRoom(host, 'sock_host', { maxPlayers: 4, category: 'general', length: 'medium', difficulty: 'medium', vehicleId: 'apex-gt' })
    const code = (createRes as any).data.code
    roomManager.joinRoom(p2, 'sock_p2', code, 'phantom-r')
    roomManager.joinRoom(p3, 'sock_p3', code, 'vortex-turbo')

    // Host leaves private room -> room must close
    const leaveRes = roomManager.leaveRoom('usr_host')
    expect(leaveRes.success).toBe(true)
    if (!leaveRes.success) return
    expect(leaveRes.data.closed).toBe(true)
    expect(leaveRes.data.reason).toBe('HOST_CLOSED')
    expect(leaveRes.data.snapshot).toBeNull()

    // All members must be freed from the room
    expect(roomManager.getRoomForUser('usr_host')).toBeNull()
    expect(roomManager.getRoomForUser('usr_p2')).toBeNull()
    expect(roomManager.getRoomForUser('usr_p3')).toBeNull()
  })

  it('6b. removes only the non-host when a non-host leaves a private room', () => {
    const host = { id: 'usr_host', username: 'host_racer', displayName: 'Host Racer', avatar: 'apex-predator' }
    const p2 = { id: 'usr_p2', username: 'racer_two', displayName: 'Racer Two', avatar: 'cyber-sport' }
    const p3 = { id: 'usr_p3', username: 'racer_three', displayName: 'Racer Three', avatar: 'phantom-r' }

    const createRes = roomManager.createRoom(host, 'sock_host', { maxPlayers: 4, category: 'general', length: 'medium', difficulty: 'medium', vehicleId: 'apex-gt' })
    const code = (createRes as any).data.code
    roomManager.joinRoom(p2, 'sock_p2', code, 'phantom-r')
    roomManager.joinRoom(p3, 'sock_p3', code, 'vortex-turbo')

    // Non-host P2 leaves
    const leaveRes = roomManager.leaveRoom('usr_p2')
    expect(leaveRes.success).toBe(true)
    if (!leaveRes.success) return
    expect(leaveRes.data.closed).toBe(false)
    expect(leaveRes.data.snapshot).not.toBeNull()
    expect(leaveRes.data.snapshot!.members.length).toBe(2)
    expect(leaveRes.data.snapshot!.hostId).toBe('usr_host')
    expect(roomManager.getRoomForUser('usr_p2')).toBeNull()
    expect(roomManager.getRoomForUser('usr_host')).not.toBeNull()
  })

  it('6c. migrates host in matchmade room when matchmade host leaves', () => {
    const p1 = { id: 'usr_m1', username: 'racer_1', displayName: 'Racer 1', avatar: 'apex', socketId: 's1' }
    const p2 = { id: 'usr_m2', username: 'racer_2', displayName: 'Racer 2', avatar: 'apex', socketId: 's2' }
    const mmRes = roomManager.createMatchmadeRoom([p1, p2], {
      category: 'general',
      length: 'medium',
      difficulty: 'medium',
      maxPlayers: 2,
    })
    expect(mmRes.success).toBe(true)

    const leaveRes = roomManager.leaveRoom('usr_m1')
    expect(leaveRes.success).toBe(true)
    if (!leaveRes.success) return
    expect(leaveRes.data.closed).toBe(false)
    expect(leaveRes.data.snapshot!.hostId).toBe('usr_m2')
  })

  it('7. closes room automatically when the last member departs', () => {
    const host = { id: 'usr_host', username: 'host_racer', displayName: 'Host Racer', avatar: 'apex-predator' }
    roomManager.createRoom(host, 'sock_host', { maxPlayers: 4, category: 'general', length: 'medium', difficulty: 'medium', vehicleId: 'apex-gt' })

    const leaveRes = roomManager.leaveRoom('usr_host')
    expect(leaveRes.success).toBe(true)
    if (!leaveRes.success) return
    expect(leaveRes.data.closed).toBe(true)
    expect(roomManager.getRoomForUser('usr_host')).toBeNull()
  })

  it('8. supports kicking members and prevents kicked members from rejoining', () => {
    const host = { id: 'usr_host', username: 'host_racer', displayName: 'Host Racer', avatar: 'apex-predator' }
    const p2 = { id: 'usr_p2', username: 'racer_two', displayName: 'Racer Two', avatar: 'cyber-sport' }
    const createRes = roomManager.createRoom(host, 'sock_host', { maxPlayers: 4, category: 'general', length: 'medium', difficulty: 'medium', vehicleId: 'apex-gt' })
    const code = (createRes as any).data.code
    roomManager.joinRoom(p2, 'sock_p2', code, 'phantom-r')

    const kickRes = roomManager.kickMember('usr_host', 'usr_p2')
    expect(kickRes.success).toBe(true)

    // P2 tries to rejoin
    const rejoinRes = roomManager.joinRoom(p2, 'sock_p2', code, 'phantom-r')
    expect(rejoinRes.success).toBe(false)
    if (!rejoinRes.success) {
      expect(rejoinRes.error.code).toBe('USER_BLOCKED')
    }
  })

  it('9. handleSocketReconnect restores connection, updates socket, and cancels 30s eviction timer', async () => {
    const { vi } = await import('vitest')
    vi.useFakeTimers()
    try {
      const host = { id: 'usr_host', username: 'host_racer', displayName: 'Host Racer', avatar: 'apex-predator' }
      const p2 = { id: 'usr_p2', username: 'racer_two', displayName: 'Racer Two', avatar: 'cyber-sport' }
      const createRes = roomManager.createRoom(host, 'sock_host', { maxPlayers: 4, category: 'general', length: 'medium', difficulty: 'medium', vehicleId: 'apex-gt' })
      const code = (createRes as any).data.code
      roomManager.joinRoom(p2, 'sock_p2_old', code, 'phantom-r')

      let graceExpired = false
      const discSnap = roomManager.handleSocketDisconnect('sock_p2_old', 'usr_p2', () => {
        graceExpired = true
      })
      expect(discSnap).not.toBeNull()
      expect(discSnap!.members.find((m) => m.id === 'usr_p2')?.isConnected).toBe(false)

      vi.advanceTimersByTime(10000)

      const reconSnap = roomManager.handleSocketReconnect('usr_p2', 'sock_p2_new')
      expect(reconSnap).not.toBeNull()
      expect(reconSnap!.members.find((m) => m.id === 'usr_p2')?.isConnected).toBe(true)

      // Advance past original 30s deadline
      vi.advanceTimersByTime(25000)
      expect(graceExpired).toBe(false)

      const currentRoom = roomManager.getRoomForUser('usr_p2')
      expect(currentRoom).not.toBeNull()
      expect(currentRoom!.members.find((m) => m.id === 'usr_p2')?.isConnected).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })
})
