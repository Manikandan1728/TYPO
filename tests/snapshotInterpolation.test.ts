import { describe, it, expect, beforeEach } from 'vitest'
import { SnapshotInterpolationBuffer } from '../src/features/multiplayer/services/snapshotInterpolationBuffer'
import type { RaceSnapshot, AuthoritativePlayerState } from '../src/features/multiplayer/types/race.types'

function makeMockPlayer(id: string, progress: number, isFinished = false, cursor = 10): AuthoritativePlayerState {
  return {
    id,
    username: id,
    displayName: id,
    avatar: 'AV',
    vehicleId: 'apex-gt',
    isConnected: true,
    isFinished,
    finishTimestamp: isFinished ? 10000 : null,
    finalRank: isFinished ? 1 : null,
    isDNF: false,
    disqualifiedReason: null,
    validatedCursorIndex: cursor,
    isStrictBlocked: false,
    uncorrectedErrorIndex: null,
    lastAcknowledgedSeq: cursor,
    totalInputs: cursor,
    correctInputs: cursor,
    incorrectInputs: 0,
    corrections: 0,
    grossWpm: 60,
    correctWpm: 60,
    netWpm: 60,
    accuracy: 100,
    progressNormalized: progress,
    currentRank: 1,
  }
}

function makeMockSnapshot(raceId: string, version: number, serverTime: number, progressA: number, isFinishedA = false): RaceSnapshot {
  return {
    raceId,
    roomId: 'room-1',
    state: 'racing',
    version,
    serverTime,
    countdownStartAt: 0,
    officialStartAt: 3000,
    deadlineAt: 603000,
    passage: {
      id: 'p1',
      title: 'Passage 1',
      author: 'Author',
      lengthCategory: 'short',
      characterCount: 100,
      wordCount: 20,
    },
    players: [
      makeMockPlayer('player-a', progressA, isFinishedA),
      makeMockPlayer('player-b', progressA * 0.8),
    ],
    totalPlayers: 2,
    finishedCount: isFinishedA ? 1 : 0,
  }
}

describe('SnapshotInterpolationBuffer', () => {
  let buffer: SnapshotInterpolationBuffer

  beforeEach(() => {
    buffer = new SnapshotInterpolationBuffer(100, 10)
  })

  it('1. accepts ordered snapshots and rejects stale versions', () => {
    const snap1 = makeMockSnapshot('race-1', 1, 1000, 0.1)
    const snap2 = makeMockSnapshot('race-1', 2, 1100, 0.2)
    const staleSnap = makeMockSnapshot('race-1', 1, 1050, 0.15)

    expect(buffer.pushSnapshot(snap1)).toBe(true)
    expect(buffer.pushSnapshot(snap2)).toBe(true)
    expect(buffer.pushSnapshot(staleSnap)).toBe(false)
    expect(buffer.getBufferSize()).toBe(2)
  })

  it('2. isolates race IDs and resets when new race starts', () => {
    const snap1 = makeMockSnapshot('race-1', 1, 1000, 0.1)
    buffer.pushSnapshot(snap1)

    const snap2 = makeMockSnapshot('race-2', 1, 2000, 0.0)
    expect(buffer.pushSnapshot(snap2)).toBe(true)
    expect(buffer.getBufferSize()).toBe(1)
  })

  it('3. bounds buffer size to maximum capacity', () => {
    for (let i = 1; i <= 15; i++) {
      buffer.pushSnapshot(makeMockSnapshot('race-1', i, 1000 + i * 100, i * 0.05))
    }
    expect(buffer.getBufferSize()).toBe(10)
  })

  it('4. smoothly interpolates progress between two confirmed snapshots', () => {
    const snap0 = makeMockSnapshot('race-1', 1, 1000, 0.2)
    const snap1 = makeMockSnapshot('race-1', 2, 1200, 0.4)

    buffer.pushSnapshot(snap0)
    buffer.pushSnapshot(snap1)

    // Interpolate midpoint: targetRenderTime = 1100 (halfway between 1000 and 1200)
    const frame = buffer.interpolate(1100)
    expect(frame).not.toBeNull()
    const pA = frame!.participants.find((p) => p.id === 'player-a')
    expect(pA).toBeDefined()
    // Progress halfway between 0.2 and 0.4 = 0.3
    expect(pA!.visualProgress).toBeCloseTo(0.3, 3)
  })

  it('5. prevents visual finish-line crossing before authoritative completion', () => {
    const snap0 = makeMockSnapshot('race-1', 1, 1000, 0.95, false)
    const snap1 = makeMockSnapshot('race-1', 2, 1200, 0.99, false)

    buffer.pushSnapshot(snap0)
    buffer.pushSnapshot(snap1)

    // Even at end, if isFinished is false, visualProgress must not reach 1.0
    const frame = buffer.interpolate(1300)
    expect(frame).not.toBeNull()
    const pA = frame!.participants.find((p) => p.id === 'player-a')
    expect(pA!.visualProgress).toBeLessThan(1.0)
  })

  it('6. clamps to 1.0 when server marks player as finished', () => {
    const snapFinished = makeMockSnapshot('race-1', 3, 1300, 1.0, true)
    buffer.pushSnapshot(snapFinished)

    const frame = buffer.interpolate(1300)
    const pA = frame!.participants.find((p) => p.id === 'player-a')
    expect(pA!.visualProgress).toBe(1.0)
    expect(pA!.isFinished).toBe(true)
  })
})

