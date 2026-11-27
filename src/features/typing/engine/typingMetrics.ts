import type {
  CharacterWeakness,
  KeystrokeEvent,
  TypingMetrics,
  WpmSnapshot,
} from '../types/typing.types'
import type { TypingEngineState } from './typingEngine'

/**
 * Calculate Gross WPM: (all characters typed / 5) / (elapsed minutes).
 */
export function calculateGrossWpm(totalChars: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0 || totalChars <= 0) return 0
  const minutes = elapsedSeconds / 60
  return Math.round(((totalChars / 5) / minutes) * 10) / 10
}

/**
 * Calculate Correct WPM: (correct characters / 5) / (elapsed minutes).
 */
export function calculateCorrectWpm(correctChars: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0 || correctChars <= 0) return 0
  const minutes = elapsedSeconds / 60
  return Math.round(((correctChars / 5) / minutes) * 10) / 10
}

/**
 * Calculate Net WPM: Gross WPM minus (uncorrected errors / elapsed minutes).
 */
export function calculateNetWpm(
  grossWpm: number,
  uncorrectedErrors: number,
  elapsedSeconds: number
): number {
  if (elapsedSeconds <= 0) return 0
  const minutes = elapsedSeconds / 60
  const errorPenalty = uncorrectedErrors / minutes
  const net = Math.max(0, grossWpm - errorPenalty)
  return Math.round(net * 10) / 10
}

/**
 * Calculate Accuracy Percentage: (correct inputs / total inputs) * 100.
 */
export function calculateAccuracy(correctInputs: number, totalInputs: number): number {
  if (totalInputs <= 0) return 100
  const pct = (correctInputs / totalInputs) * 100
  return Math.round(pct * 10) / 10
}

/**
 * Calculate typing consistency percentage based on coefficient of variation
 * across time-series WPM snapshots.
 */
export function calculateConsistency(snapshots: readonly WpmSnapshot[]): number {
  if (snapshots.length < 2) return 100

  // Filter out any initial 0-speed warming samples
  const activeSamples = snapshots.map((s) => s.correctWpm).filter((wpm) => wpm > 0)
  if (activeSamples.length < 2) return 100

  const mean = activeSamples.reduce((acc, val) => acc + val, 0) / activeSamples.length
  if (mean <= 0) return 100

  const variance =
    activeSamples.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / activeSamples.length
  const standardDeviation = Math.sqrt(variance)

  const coefficientOfVariation = standardDeviation / mean
  const consistency = Math.max(0, Math.min(100, (1 - coefficientOfVariation) * 100))

  return Math.round(consistency * 10) / 10
}

/**
 * Analyze keystroke events to build character weakness statistics and error rates.
 */
export function analyzeCharacterWeaknesses(
  keystrokes: readonly KeystrokeEvent[]
): Record<string, CharacterWeakness> {
  const result: Record<string, { total: number; errors: number }> = {}

  for (const ks of keystrokes) {
    if (ks.isBackspace) continue

    const char = ks.expectedChar.toLowerCase()
    if (!char || char === ' ') continue

    if (!result[char]) {
      result[char] = { total: 0, errors: 0 }
    }

    result[char].total += 1
    if (!ks.isCorrect) {
      result[char].errors += 1
    }
  }

  const weaknesses: Record<string, CharacterWeakness> = {}

  for (const [char, stats] of Object.entries(result)) {
    const errorRate = stats.total > 0 ? stats.errors / stats.total : 0
    weaknesses[char] = {
      char,
      totalAttempts: stats.total,
      errorCount: stats.errors,
      errorRate: Math.round(errorRate * 1000) / 1000,
    }
  }

  return weaknesses
}

/**
 * Calculate comprehensive typing metrics from engine state and elapsed duration.
 */
export function computeTypingMetrics(
  state: TypingEngineState,
  elapsedSeconds: number,
  existingSnapshots: readonly WpmSnapshot[] = []
): TypingMetrics {
  const grossWpm = calculateGrossWpm(state.totalInputs, elapsedSeconds)
  const correctWpm = calculateCorrectWpm(state.correctInputs, elapsedSeconds)
  const netWpm = calculateNetWpm(grossWpm, state.uncorrectedErrors, elapsedSeconds)
  const accuracyPercentage = calculateAccuracy(state.correctInputs, state.totalInputs)
  const consistencyPercentage = calculateConsistency(existingSnapshots)
  const characterWeaknesses = analyzeCharacterWeaknesses(state.keystrokes)

  return {
    grossWpm,
    correctWpm,
    netWpm,
    accuracyPercentage,
    consistencyPercentage,
    elapsedSeconds: Math.round(elapsedSeconds * 10) / 10,
    totalCharactersTyped: state.totalInputs,
    correctCharacters: state.correctInputs,
    incorrectCharacters: state.incorrectInputs,
    correctedMistakes: state.correctedErrors,
    uncorrectedMistakes: state.uncorrectedErrors,
    wpmSnapshots: [...existingSnapshots],
    characterWeaknesses,
  }
}
