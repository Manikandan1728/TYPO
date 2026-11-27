import { describe, expect, it } from 'vitest'
import {
  calculateGrossWpm,
  calculateCorrectWpm,
  calculateNetWpm,
  calculateAccuracy,
  calculateConsistency,
  analyzeCharacterWeaknesses,
} from '../src/features/typing/engine/typingMetrics'
import type { KeystrokeEvent, WpmSnapshot } from '../src/features/typing/types/typing.types'

describe('Typing Metrics Engine', () => {
  it('calculates standard Gross WPM and Correct WPM', () => {
    // 300 characters in 60 seconds (1 minute) = 300 / 5 / 1 = 60 WPM
    expect(calculateGrossWpm(300, 60)).toBe(60)

    // 150 characters in 30 seconds = 150 / 5 / 0.5 = 60 WPM
    expect(calculateCorrectWpm(150, 30)).toBe(60)

    // Fractional rounding
    expect(calculateGrossWpm(103, 30)).toBe(41.2)
  })

  it('safely handles zero and negative durations without dividing by zero', () => {
    expect(calculateGrossWpm(100, 0)).toBe(0)
    expect(calculateGrossWpm(100, -5)).toBe(0)
    expect(calculateCorrectWpm(0, 60)).toBe(0)
    expect(calculateNetWpm(50, 2, 0)).toBe(0)
    expect(calculateAccuracy(0, 0)).toBe(100)
  })

  it('calculates Net WPM subtracting uncorrected errors per elapsed minute', () => {
    // Gross 60 WPM in 60s (1 min), with 5 uncorrected errors -> 60 - 5 = 55 Net WPM
    expect(calculateNetWpm(60, 5, 60)).toBe(55)

    // Gross 40 WPM in 30s (0.5 min), 10 uncorrected errors -> penalty is 20 -> 40 - 20 = 20 Net WPM
    expect(calculateNetWpm(40, 10, 30)).toBe(20)

    // Net WPM does not drop below zero
    expect(calculateNetWpm(20, 50, 60)).toBe(0)
  })

  it('calculates accuracy percentage accurately', () => {
    expect(calculateAccuracy(95, 100)).toBe(95)
    expect(calculateAccuracy(198, 200)).toBe(99)
    expect(calculateAccuracy(0, 10)).toBe(0)
  })

  it('calculates consistency percentage based on coefficient of variation', () => {
    // Perfectly consistent snapshots: CV = 0 -> Consistency = 100%
    const flatSnapshots: WpmSnapshot[] = [
      { timestamp: 1000, elapsedSeconds: 1, grossWpm: 60, correctWpm: 60, rawErrors: 0 },
      { timestamp: 2000, elapsedSeconds: 2, grossWpm: 60, correctWpm: 60, rawErrors: 0 },
      { timestamp: 3000, elapsedSeconds: 3, grossWpm: 60, correctWpm: 60, rawErrors: 0 },
    ]
    expect(calculateConsistency(flatSnapshots)).toBe(100)

    // Fluctuating snapshots
    const variableSnapshots: WpmSnapshot[] = [
      { timestamp: 1000, elapsedSeconds: 1, grossWpm: 40, correctWpm: 40, rawErrors: 0 },
      { timestamp: 2000, elapsedSeconds: 2, grossWpm: 80, correctWpm: 80, rawErrors: 0 },
      { timestamp: 3000, elapsedSeconds: 3, grossWpm: 60, correctWpm: 60, rawErrors: 0 },
    ]
    const consistency = calculateConsistency(variableSnapshots)
    expect(consistency).toBeGreaterThan(0)
    expect(consistency).toBeLessThan(100)
  })

  it('analyzes character weakness statistics accurately from keystroke events', () => {
    const keystrokes: KeystrokeEvent[] = [
      { key: 'a', expectedChar: 'a', timestamp: 100, isCorrect: true, isBackspace: false, cursorIndex: 0 },
      { key: 'a', expectedChar: 'a', timestamp: 200, isCorrect: true, isBackspace: false, cursorIndex: 1 },
      { key: 'x', expectedChar: 'b', timestamp: 300, isCorrect: false, isBackspace: false, cursorIndex: 2 },
      { key: 'b', expectedChar: 'b', timestamp: 400, isCorrect: true, isBackspace: false, cursorIndex: 2 },
      { key: 'Backspace', expectedChar: 'b', timestamp: 350, isCorrect: true, isBackspace: true, cursorIndex: 2 },
    ]

    const weaknesses = analyzeCharacterWeaknesses(keystrokes)
    expect(weaknesses['a']).toEqual({
      char: 'a',
      totalAttempts: 2,
      errorCount: 0,
      errorRate: 0,
    })
    expect(weaknesses['b']).toEqual({
      char: 'b',
      totalAttempts: 2,
      errorCount: 1,
      errorRate: 0.5,
    })
  })
})
