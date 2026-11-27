import type { WritingMetricsData, SpeedTrendPoint } from '../types/writing.types'
import { countWords, countParagraphs } from '../utils/textStatistics'

/**
 * Configuration options for the metrics engine.
 */
export interface MetricsEngineConfig {
  /** Time in ms before a writer is considered idle. Default: 5000ms (5s) */
  inactivityThresholdMs?: number
}

export const DEFAULT_INACTIVITY_THRESHOLD_MS = 5000

/**
 * Calculates gross typing WPM based on standard typing measurement:
 * 1 word = 5 entered characters.
 * Gross WPM = (enteredCharacters / 5) / elapsedMinutes.
 */
export function calculateGrossWpm(enteredCharacters: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0 || enteredCharacters <= 0) return 0
  const elapsedMinutes = elapsedSeconds / 60
  const wpm = (enteredCharacters / 5) / elapsedMinutes
  return Math.round(wpm * 10) / 10
}

/**
 * Calculates composition WPM based on actual unique essay words composed:
 * Composition WPM = currentEssayWordCount / elapsedMinutes.
 */
export function calculateCompositionWpm(wordCount: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0 || wordCount <= 0) return 0
  const elapsedMinutes = elapsedSeconds / 60
  const wpm = wordCount / elapsedMinutes
  return Math.round(wpm * 10) / 10
}

/**
 * Calculates active composition WPM based on time the writer was actively typing:
 * Active Composition WPM = currentEssayWordCount / activeWritingMinutes.
 */
export function calculateActiveCompositionWpm(wordCount: number, activeWritingSeconds: number): number {
  if (activeWritingSeconds <= 0 || wordCount <= 0) return 0
  const activeMinutes = activeWritingSeconds / 60
  const wpm = wordCount / activeMinutes
  return Math.round(wpm * 10) / 10
}

/**
 * Creates empty initial metrics data.
 */
export function createInitialMetrics(): WritingMetricsData {
  return {
    wordCount: 0,
    characterCount: 0,
    characterCountNoSpaces: 0,
    charactersEntered: 0,
    charactersDeleted: 0,
    pasteCount: 0,
    charactersPasted: 0,
    paragraphCount: 0,
    grossWpm: 0,
    compositionWpm: 0,
    activeCompositionWpm: 0,
    totalElapsedSeconds: 0,
    activeWritingSeconds: 0,
    idleSeconds: 0,
    targetCompletionPercentage: 0,
    speedTrend: [],
  }
}

/**
 * Computes updated metrics from text, activity counters, and elapsed time.
 */
export function computeMetrics(params: {
  text: string
  charactersEntered: number
  charactersDeleted: number
  pasteCount: number
  charactersPasted: number
  totalElapsedSeconds: number
  activeWritingSeconds: number
  wordTarget: number
  speedTrend?: SpeedTrendPoint[]
}): WritingMetricsData {
  const {
    text,
    charactersEntered,
    charactersDeleted,
    pasteCount,
    charactersPasted,
    totalElapsedSeconds,
    activeWritingSeconds,
    wordTarget,
    speedTrend = [],
  } = params

  const wordCount = countWords(text)
  const characterCount = text.length
  const characterCountNoSpaces = text.replace(/\s/g, '').length
  const paragraphCount = countParagraphs(text)

  const grossWpm = calculateGrossWpm(charactersEntered, totalElapsedSeconds)
  const compositionWpm = calculateCompositionWpm(wordCount, totalElapsedSeconds)
  const activeCompositionWpm = calculateActiveCompositionWpm(wordCount, activeWritingSeconds)

  const idleSeconds = Math.max(0, totalElapsedSeconds - activeWritingSeconds)
  const targetCompletionPercentage = wordTarget > 0
    ? Math.min(100, Math.round((wordCount / wordTarget) * 100))
    : 100

  return {
    wordCount,
    characterCount,
    characterCountNoSpaces,
    charactersEntered,
    charactersDeleted,
    pasteCount,
    charactersPasted,
    paragraphCount,
    grossWpm,
    compositionWpm,
    activeCompositionWpm,
    totalElapsedSeconds,
    activeWritingSeconds,
    idleSeconds,
    targetCompletionPercentage,
    speedTrend,
  }
}
