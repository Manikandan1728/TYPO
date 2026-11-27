import { describe, it, expect, beforeEach } from 'vitest'
import {
  calculateAccuracy,
  calculateCorrectWpm,
  calculateGrossWpm,
  calculateNetWpm,
  processAuthoritativeInput,
  rankPlayers,
} from '../src/modules/multiplayer/races/raceEngine.js'
import type {
  AuthoritativePassage,
  AuthoritativePlayerState,
  RaceInputOp,
} from '../src/modules/multiplayer/races/race.types.js'

describe('Authoritative Race Engine Suite (Pure Domain)', () => {
  const mockPassage: AuthoritativePassage = {
    id: 'test-passage',
    title: 'Test Passage',
    author: 'Tester',
    genre: 'technology',
    lengthCategory: 'short',
    text: 'Quick race text.',
    characterCount: 16,
    wordCount: 3,
    version: 1,
  }

  let player: AuthoritativePlayerState

  beforeEach(() => {
    player = {
      id: 'driver-1',
      username: 'driverA',
      displayName: 'Driver Alpha',
      avatar: 'DA',
      vehicleId: 'apex-gt',
      isConnected: true,
      isFinished: false,
      finishTimestamp: null,
      finalRank: null,
      isDNF: false,
      disqualifiedReason: null,
      validatedCursorIndex: 0,
      isStrictBlocked: false,
      uncorrectedErrorIndex: null,
      lastAcknowledgedSeq: -1,
      totalInputs: 0,
      correctInputs: 0,
      incorrectInputs: 0,
      corrections: 0,
      grossWpm: 0,
      correctWpm: 0,
      netWpm: 0,
      accuracy: 100,
      progressNormalized: 0,
      currentRank: 1,
    }
  })

  it('1. correctly advances validated cursor on correct character', () => {
    const op: RaceInputOp = { sequenceNumber: 0, opType: 'char', character: 'Q' }
    const updated = processAuthoritativeInput(player, op, mockPassage, 1000, 0)

    expect(updated.validatedCursorIndex).toBe(1)
    expect(updated.correctInputs).toBe(1)
    expect(updated.incorrectInputs).toBe(0)
    expect(updated.isStrictBlocked).toBe(false)
    expect(updated.lastAcknowledgedSeq).toBe(0)
    expect(updated.progressNormalized).toBeCloseTo(1 / 16, 2)
  })

  it('2. activates strict error barrier on incorrect character and prevents advance', () => {
    const op: RaceInputOp = { sequenceNumber: 0, opType: 'char', character: 'X' }
    const updated = processAuthoritativeInput(player, op, mockPassage, 1000, 0)

    expect(updated.validatedCursorIndex).toBe(0) // Did NOT advance
    expect(updated.correctInputs).toBe(0)
    expect(updated.incorrectInputs).toBe(1)
    expect(updated.isStrictBlocked).toBe(true)
    expect(updated.uncorrectedErrorIndex).toBe(0)

    // Additional keystroke while blocked must not advance
    const op2: RaceInputOp = { sequenceNumber: 1, opType: 'char', character: 'Q' }
    const blockedUpdated = processAuthoritativeInput(updated, op2, mockPassage, 1000, 0)
    expect(blockedUpdated.validatedCursorIndex).toBe(0)
    expect(blockedUpdated.incorrectInputs).toBe(2)
  })

  it('3. unblocks strict barrier with backspace and allows forward progress', () => {
    // 1. Mistype
    const op1: RaceInputOp = { sequenceNumber: 0, opType: 'char', character: 'z' }
    let state = processAuthoritativeInput(player, op1, mockPassage, 1000, 0)
    expect(state.isStrictBlocked).toBe(true)

    // 2. Backspace
    const op2: RaceInputOp = { sequenceNumber: 1, opType: 'backspace' }
    state = processAuthoritativeInput(state, op2, mockPassage, 1000, 0)
    expect(state.isStrictBlocked).toBe(false)
    expect(state.corrections).toBe(1)

    // 3. Correct key
    const op3: RaceInputOp = { sequenceNumber: 2, opType: 'char', character: 'Q' }
    state = processAuthoritativeInput(state, op3, mockPassage, 1000, 0)
    expect(state.validatedCursorIndex).toBe(1)
    expect(state.correctInputs).toBe(1)
  })

  it('4. ignores duplicate or out-of-order sequence numbers idempotently', () => {
    const op1: RaceInputOp = { sequenceNumber: 0, opType: 'char', character: 'Q' }
    const state1 = processAuthoritativeInput(player, op1, mockPassage, 1000, 0)
    expect(state1.validatedCursorIndex).toBe(1)

    // Replay sequence 0
    const stateReplay = processAuthoritativeInput(state1, op1, mockPassage, 1000, 0)
    expect(stateReplay.validatedCursorIndex).toBe(1)
    expect(stateReplay.totalInputs).toBe(1)
  })

  it('5. derives accurate mathematical typing metrics', () => {
    // 50 total chars in 30 seconds = (50/5) / (30/60) = 10 / 0.5 = 20 WPM
    expect(calculateGrossWpm(50, 30)).toBe(20)
    expect(calculateCorrectWpm(45, 30)).toBe(18)
    expect(calculateNetWpm(20, 1, 30)).toBe(18)
    expect(calculateAccuracy(45, 50)).toBe(90)
  })

  it('6. deterministically ranks racers: finished racers beat active racers, ordered by finish time', () => {
    const p1: AuthoritativePlayerState = {
      ...player,
      id: 'p1',
      validatedCursorIndex: 16,
      isFinished: true,
      finishTimestamp: 5000,
    }
    const p2: AuthoritativePlayerState = {
      ...player,
      id: 'p2',
      validatedCursorIndex: 16,
      isFinished: true,
      finishTimestamp: 4200, // Finished faster!
    }
    const p3: AuthoritativePlayerState = {
      ...player,
      id: 'p3',
      validatedCursorIndex: 10,
      isFinished: false,
    }

    const ranked = rankPlayers([p1, p2, p3])
    expect(ranked[0].id).toBe('p2')
    expect(ranked[0].currentRank).toBe(1)
    expect(ranked[1].id).toBe('p1')
    expect(ranked[1].currentRank).toBe(2)
    expect(ranked[2].id).toBe('p3')
    expect(ranked[2].currentRank).toBe(3)
  })
})
