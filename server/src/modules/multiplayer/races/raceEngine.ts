import type {
  AuthoritativePassage,
  AuthoritativePlayerState,
  PlayerFinishResult,
  RaceInputOp,
} from './race.types.js'

/**
 * Pure functions for authoritative typing validation, strict error enforcement,
 * and deterministic metric calculations.
 */

export function calculateGrossWpm(totalInputs: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0 || totalInputs <= 0) return 0
  const minutes = elapsedSeconds / 60
  return Math.round(((totalInputs / 5) / minutes) * 10) / 10
}

export function calculateCorrectWpm(correctInputs: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0 || correctInputs <= 0) return 0
  const minutes = elapsedSeconds / 60
  return Math.round(((correctInputs / 5) / minutes) * 10) / 10
}

export function calculateNetWpm(
  grossWpm: number,
  uncorrectedErrors: number,
  elapsedSeconds: number,
): number {
  if (elapsedSeconds <= 0) return 0
  const minutes = elapsedSeconds / 60
  const errorPenalty = uncorrectedErrors / minutes
  const net = Math.max(0, grossWpm - errorPenalty)
  return Math.round(net * 10) / 10
}

export function calculateAccuracy(correctInputs: number, totalInputs: number): number {
  if (totalInputs <= 0) return 100
  const pct = (correctInputs / totalInputs) * 100
  return Math.round(pct * 10) / 10
}

/**
 * Processes a single input operation against a player's authoritative state and the race passage.
 * Enforces strict error barrier:
 * - If blocked, only 'backspace' clears the blocking error. Additional character keystrokes count as mistakes and do not advance.
 * - If not blocked, character matches expected passage char -> advances cursor.
 * - If not blocked, character does not match -> enters blocked state, increments incorrectInputs.
 */
export function processAuthoritativeInput(
  player: AuthoritativePlayerState,
  op: RaceInputOp,
  passage: AuthoritativePassage,
  now: number,
  officialStartAt: number,
): AuthoritativePlayerState {
  // If player already finished or race hasn't started, no state change
  if (player.isFinished || player.isDNF) {
    return player
  }

  // Idempotency: ignore duplicate or backwards sequence numbers
  if (op.sequenceNumber <= player.lastAcknowledgedSeq) {
    return player
  }

  let validatedCursorIndex = player.validatedCursorIndex
  let isStrictBlocked = player.isStrictBlocked
  let uncorrectedErrorIndex = player.uncorrectedErrorIndex
  let totalInputs = player.totalInputs
  let correctInputs = player.correctInputs
  let incorrectInputs = player.incorrectInputs
  let corrections = player.corrections

  if (op.opType === 'backspace') {
    totalInputs++
    if (isStrictBlocked) {
      // Clear the strict error barrier
      isStrictBlocked = false
      uncorrectedErrorIndex = null
      corrections++
    }
  } else if (op.opType === 'char' && op.character) {
    totalInputs++

    if (isStrictBlocked) {
      // Already blocked: typing more characters while blocked counts as extra mistakes and does NOT advance
      incorrectInputs++
    } else {
      const expectedChar = passage.text[validatedCursorIndex]
      if (op.character === expectedChar) {
        // Valid advancement
        correctInputs++
        validatedCursorIndex++
      } else {
        // Mistake! Activate strict barrier
        incorrectInputs++
        isStrictBlocked = true
        uncorrectedErrorIndex = validatedCursorIndex
      }
    }
  }

  const totalPassageChars = passage.text ? passage.text.length : passage.characterCount
  const isFinished = validatedCursorIndex >= totalPassageChars
  const finishTimestamp = isFinished ? (player.finishTimestamp || now) : null

  // Calculate live metrics
  const elapsedSeconds = Math.max(0.1, (now - officialStartAt) / 1000)
  const grossWpm = calculateGrossWpm(totalInputs, elapsedSeconds)
  const correctWpm = calculateCorrectWpm(validatedCursorIndex, elapsedSeconds)
  const netWpm = calculateNetWpm(grossWpm, isStrictBlocked ? 1 : 0, elapsedSeconds)
  const accuracy = calculateAccuracy(correctInputs, totalInputs)
  const progressNormalized = Math.min(
    1,
    Math.round((validatedCursorIndex / totalPassageChars) * 1000) / 1000,
  )

  return {
    ...player,
    validatedCursorIndex,
    isStrictBlocked,
    uncorrectedErrorIndex,
    lastAcknowledgedSeq: op.sequenceNumber,
    totalInputs,
    correctInputs,
    incorrectInputs,
    corrections,
    grossWpm,
    correctWpm,
    netWpm,
    accuracy,
    progressNormalized,
    isFinished,
    finishTimestamp,
  }
}

/**
 * Computes deterministic live rankings across all participants.
 * Order:
 * 1. Finished players ordered ascending by finishTimestamp (earliest finish wins)
 * 2. Active players ordered descending by validatedCursorIndex
 * 3. Tie-breaker: lowest uncorrected mistakes, then earliest joinedAt/id
 * 4. DNF players placed at bottom
 */
export function rankPlayers(
  players: readonly AuthoritativePlayerState[],
): AuthoritativePlayerState[] {
  const sorted = [...players].sort((a, b) => {
    // DNF players always last
    if (a.isDNF && !b.isDNF) return 1
    if (!a.isDNF && b.isDNF) return -1

    // Finished players rank by finishTimestamp
    if (a.isFinished && b.isFinished) {
      const timeDiff = (a.finishTimestamp || 0) - (b.finishTimestamp || 0)
      if (timeDiff !== 0) return timeDiff
      return a.id.localeCompare(b.id)
    }

    // A finished player beats an active player
    if (a.isFinished && !b.isFinished) return -1
    if (!a.isFinished && b.isFinished) return 1

    // Active players rank by validated cursor progress
    if (a.validatedCursorIndex !== b.validatedCursorIndex) {
      return b.validatedCursorIndex - a.validatedCursorIndex
    }

    // Tie-break: lowest mistakes
    if (a.incorrectInputs !== b.incorrectInputs) {
      return a.incorrectInputs - b.incorrectInputs
    }

    // Stable tie-break by ID
    return a.id.localeCompare(b.id)
  })

  return sorted.map((p, idx) => ({
    ...p,
    currentRank: idx + 1,
    finalRank: p.isFinished || p.isDNF ? p.finalRank || idx + 1 : null,
  }))
}

/**
 * Builds final immutable results for completed race.
 */
export function generateFinalStandings(
  rankedPlayers: readonly AuthoritativePlayerState[],
  officialStartAt: number,
): PlayerFinishResult[] {
  return rankedPlayers.map((p, idx) => {
    const finishTimeMs = p.finishTimestamp
      ? Math.max(0, p.finishTimestamp - officialStartAt)
      : 0
    return {
      userId: p.id,
      username: p.username,
      displayName: p.displayName,
      vehicleId: p.vehicleId,
      rank: idx + 1,
      finishTimeMs,
      grossWpm: p.grossWpm,
      correctWpm: p.correctWpm,
      netWpm: p.netWpm,
      accuracy: p.accuracy,
      totalInputs: p.totalInputs,
      correctInputs: p.correctInputs,
      incorrectInputs: p.incorrectInputs,
      corrections: p.corrections,
      isDNF: p.isDNF,
    }
  })
}
