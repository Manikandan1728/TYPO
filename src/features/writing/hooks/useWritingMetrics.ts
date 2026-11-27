import { useState, useRef, useCallback, useEffect } from 'react'
import type { WritingMetricsData, SpeedTrendPoint } from '../types/writing.types'
import { computeMetrics, createInitialMetrics } from '../engine/metricsEngine'
import { calculateTextDiff, getUnicodeLength } from '../utils/textDiff'
import type { WritingTimer } from '../engine/timerEngine'

const TREND_SAMPLE_INTERVAL_SECONDS = 5

export interface UseWritingMetricsOptions {
  wordTarget: number
  timer: WritingTimer
  initialMetrics?: WritingMetricsData
}

export function useWritingMetrics({
  wordTarget,
  timer,
  initialMetrics,
}: UseWritingMetricsOptions) {
  const [metrics, setMetrics] = useState<WritingMetricsData>(() => initialMetrics || createInitialMetrics())

  const charactersEnteredRef = useRef<number>(initialMetrics?.charactersEntered || 0)
  const charactersDeletedRef = useRef<number>(initialMetrics?.charactersDeleted || 0)
  const pasteCountRef = useRef<number>(initialMetrics?.pasteCount || 0)
  const charactersPastedRef = useRef<number>(initialMetrics?.charactersPasted || 0)
  const pendingPasteCharsRef = useRef<number>(0)
  const lastSampledSecondRef = useRef<number>(0)
  const trendPointsRef = useRef<SpeedTrendPoint[]>(initialMetrics?.speedTrend || [])

  // Sync ref values if rehydrating
  useEffect(() => {
    if (initialMetrics) {
      charactersEnteredRef.current = initialMetrics.charactersEntered
      charactersDeletedRef.current = initialMetrics.charactersDeleted
      pasteCountRef.current = initialMetrics.pasteCount
      charactersPastedRef.current = initialMetrics.charactersPasted
      trendPointsRef.current = initialMetrics.speedTrend || []
    }
  }, [initialMetrics])

  /**
   * Tracks paste events specifically to isolate external text from mechanical keystrokes.
   */
  const handlePaste = useCallback((pastedText: string) => {
    if (pastedText && pastedText.length > 0) {
      const uLen = getUnicodeLength(pastedText)
      pasteCountRef.current += 1
      charactersPastedRef.current += uLen
      pendingPasteCharsRef.current += uLen
    }
  }, [])

  /**
   * Called on each input change in the textarea.
   * Accurately calculates added and deleted characters across typing, backspaces,
   * range replacements, and paste operations.
   */
  const handleTextChange = useCallback(
    (newText: string, previousText: string) => {
      const now = Date.now()
      timer.recordTypingEvent(now)

      const { added, deleted } = calculateTextDiff(previousText, newText)

      if (deleted > 0) {
        charactersDeletedRef.current += deleted
      }

      if (added > 0) {
        // Exclude pending pasted characters from typed characters entered
        const pastedPortion = Math.min(added, pendingPasteCharsRef.current)
        const typedPortion = added - pastedPortion
        pendingPasteCharsRef.current = Math.max(0, pendingPasteCharsRef.current - added)

        if (typedPortion > 0) {
          charactersEnteredRef.current += typedPortion
        }
      }

      const timerSnapshot = timer.getSnapshot(now)

      // Sample speed trend periodically
      if (
        timerSnapshot.totalElapsedSeconds > 0 &&
        timerSnapshot.totalElapsedSeconds - lastSampledSecondRef.current >= TREND_SAMPLE_INTERVAL_SECONDS
      ) {
        lastSampledSecondRef.current = timerSnapshot.totalElapsedSeconds
        const latestMetrics = computeMetrics({
          text: newText,
          charactersEntered: charactersEnteredRef.current,
          charactersDeleted: charactersDeletedRef.current,
          pasteCount: pasteCountRef.current,
          charactersPasted: charactersPastedRef.current,
          totalElapsedSeconds: timerSnapshot.totalElapsedSeconds,
          activeWritingSeconds: timerSnapshot.activeWritingSeconds,
          wordTarget,
          speedTrend: trendPointsRef.current,
        })

        trendPointsRef.current = [
          ...trendPointsRef.current,
          {
            timestamp: now,
            elapsedSeconds: timerSnapshot.totalElapsedSeconds,
            wpm: latestMetrics.compositionWpm,
            wordCount: latestMetrics.wordCount,
          },
        ]
      }

      const updated = computeMetrics({
        text: newText,
        charactersEntered: charactersEnteredRef.current,
        charactersDeleted: charactersDeletedRef.current,
        pasteCount: pasteCountRef.current,
        charactersPasted: charactersPastedRef.current,
        totalElapsedSeconds: timerSnapshot.totalElapsedSeconds,
        activeWritingSeconds: timerSnapshot.activeWritingSeconds,
        wordTarget,
        speedTrend: trendPointsRef.current,
      })

      setMetrics(updated)
    },
    [timer, wordTarget],
  )

  /**
   * Recalculates metrics for time ticks without text change (e.g. idle time accumulation).
   */
  const tickMetrics = useCallback(
    (currentText: string) => {
      const timerSnapshot = timer.getSnapshot(Date.now())
      const updated = computeMetrics({
        text: currentText,
        charactersEntered: charactersEnteredRef.current,
        charactersDeleted: charactersDeletedRef.current,
        pasteCount: pasteCountRef.current,
        charactersPasted: charactersPastedRef.current,
        totalElapsedSeconds: timerSnapshot.totalElapsedSeconds,
        activeWritingSeconds: timerSnapshot.activeWritingSeconds,
        wordTarget,
        speedTrend: trendPointsRef.current,
      })
      setMetrics(updated)
      return { timerSnapshot, updatedMetrics: updated }
    },
    [timer, wordTarget],
  )

  const resetMetrics = useCallback(() => {
    charactersEnteredRef.current = 0
    charactersDeletedRef.current = 0
    pasteCountRef.current = 0
    charactersPastedRef.current = 0
    pendingPasteCharsRef.current = 0
    lastSampledSecondRef.current = 0
    trendPointsRef.current = []
    setMetrics(createInitialMetrics())
  }, [])

  return {
    metrics,
    handleTextChange,
    handlePaste,
    tickMetrics,
    resetMetrics,
    charactersEnteredRef,
  }
}
