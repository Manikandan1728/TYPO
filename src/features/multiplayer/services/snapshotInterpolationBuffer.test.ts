import { describe, it, expect } from 'vitest'
import { SnapshotInterpolationBuffer } from './snapshotInterpolationBuffer'
import type { RaceSnapshot } from '../types/race.types'

function makeSnapshot(raceId: string, version: number, serverTime: number, progress: number, isFinished = false): RaceSnapshot {
  return {
    raceId,
    roomId: 'room-1',
    state: isFinished ? 'completed' : 'racing',
    version,
    serverTime,
    countdownStartAt: 1000,
    officialStartAt: 4000,
    deadlineAt: 124000,
    passage: {
      id: 'tech-001',
      title: 'Test Passage',
      author: 'Wordpace Studio',
      lengthCategory: 'short',
      characterCount: 100,
      wordCount: 20,
    },
    players: [
      {
        id: 'p1',
        username: 'racer1',
        displayName: 'Racer 1',
        avatar: 'apex-gt',
        vehicleId: 'apex-gt',
        isConnected: true,
        isFinished,
        finishTimestamp: isFinished ? serverTime : null,
        finalRank: isFinished ? 1 : null,
        isDNF: false,
        disqualifiedReason: null,
        validatedCursorIndex: Math.floor(progress * 100),
        isStrictBlocked: false,
        uncorrectedErrorIndex: null,
        lastAcknowledgedSeq: version,
        totalInputs: version,
        correctInputs: Math.floor(progress * 100),
        incorrectInputs: 0,
        corrections: 0,
        grossWpm: 90,
        correctWpm: 90,
        netWpm: 90,
        accuracy: 100,
        progressNormalized: progress,
        currentRank: 1,
      },
    ],
    totalPlayers: 1,
    finishedCount: isFinished ? 1 : 0,
  }
}

describe('SnapshotInterpolationBuffer Production Contract', () => {
  it('bounds buffer occupancy to configured maxBufferSize (default 20, renderer 25)', () => {
    const defaultBuffer = new SnapshotInterpolationBuffer()
    for (let i = 1; i <= 50; i++) {
      expect(defaultBuffer.pushSnapshot(makeSnapshot('race-1', i, 4000 + i * 100, i / 100))).toBe(true)
    }
    expect(defaultBuffer.getBufferSize()).toBe(20)

    const rendererBuffer = new SnapshotInterpolationBuffer(100, 25)
    for (let i = 1; i <= 50; i++) {
      rendererBuffer.pushSnapshot(makeSnapshot('race-1', i, 4000 + i * 100, i / 100))
    }
    expect(rendererBuffer.getBufferSize()).toBe(25)
  })

  it('rejects stale snapshot versions and prevents backward visual regression', () => {
    const buffer = new SnapshotInterpolationBuffer(100, 20)
    expect(buffer.pushSnapshot(makeSnapshot('race-1', 5, 4500, 0.5))).toBe(true)
    expect(buffer.pushSnapshot(makeSnapshot('race-1', 4, 4400, 0.4))).toBe(false)
    expect(buffer.pushSnapshot(makeSnapshot('race-1', 5, 4500, 0.5))).toBe(false)

    const frame = buffer.interpolate(4500)
    expect(frame?.participants[0].visualProgress).toBe(0.5)
  })

  it('isolates race IDs cleanly when a new race begins', () => {
    const buffer = new SnapshotInterpolationBuffer(100, 20)
    buffer.pushSnapshot(makeSnapshot('race-1', 10, 5000, 0.8))
    expect(buffer.getBufferSize()).toBe(1)

    // New active race resets buffer
    expect(buffer.pushSnapshot(makeSnapshot('race-2', 1, 10000, 0.1))).toBe(true)
    expect(buffer.getBufferSize()).toBe(1)
    expect(buffer.interpolate(10000)?.raceId).toBe('race-2')
  })

  it('enforces authoritative finish-line clamp when isFinished is false', () => {
    const buffer = new SnapshotInterpolationBuffer(100, 20)
    buffer.pushSnapshot(makeSnapshot('race-1', 1, 4100, 0.95, false))
    buffer.pushSnapshot(makeSnapshot('race-1', 2, 4200, 1.0, false))

    const frame = buffer.interpolate(4200)
    expect(frame?.participants[0].visualProgress).toBeLessThan(1.0)
  })
})
