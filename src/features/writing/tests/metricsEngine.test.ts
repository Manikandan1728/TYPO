import { describe, it, expect } from 'vitest'
import {
  calculateGrossWpm,
  calculateCompositionWpm,
  calculateActiveCompositionWpm,
  createInitialMetrics,
  computeMetrics,
} from '../engine/metricsEngine'

describe('Writing Metrics Engine', () => {
  describe('WPM calculations', () => {
    it('handles zero elapsed time safely without returning NaN or Infinity', () => {
      expect(calculateGrossWpm(100, 0)).toBe(0)
      expect(calculateCompositionWpm(50, 0)).toBe(0)
      expect(calculateActiveCompositionWpm(50, 0)).toBe(0)
      expect(calculateGrossWpm(0, 0)).toBe(0)
    })

    it('handles negative or zero character counts safely', () => {
      expect(calculateGrossWpm(-10, 60)).toBe(0)
      expect(calculateGrossWpm(0, 60)).toBe(0)
      expect(calculateCompositionWpm(0, 60)).toBe(0)
    })

    it('calculates Gross Typing WPM accurately (5 characters = 1 word)', () => {
      // 250 characters entered over 60 seconds (1 minute) = 50 words / 1 min = 50 WPM
      expect(calculateGrossWpm(250, 60)).toBe(50)

      // 500 characters over 120 seconds (2 minutes) = 100 words / 2 min = 50 WPM
      expect(calculateGrossWpm(500, 120)).toBe(50)
    })

    it('calculates Composition WPM accurately based on actual word count', () => {
      // 100 words over 120 seconds (2 minutes) = 50 WPM
      expect(calculateCompositionWpm(100, 120)).toBe(50)

      // 45 words over 60 seconds = 45 WPM
      expect(calculateCompositionWpm(45, 60)).toBe(45)
    })

    it('calculates Active Composition WPM using active writing seconds', () => {
      // 100 words in 60 seconds of active writing (even if total session was 180s)
      expect(calculateActiveCompositionWpm(100, 60)).toBe(100)
    })
  })

  describe('createInitialMetrics', () => {
    it('creates zeroed initial metrics', () => {
      const initial = createInitialMetrics()
      expect(initial.wordCount).toBe(0)
      expect(initial.characterCount).toBe(0)
      expect(initial.grossWpm).toBe(0)
      expect(initial.compositionWpm).toBe(0)
      expect(initial.activeWritingSeconds).toBe(0)
      expect(initial.idleSeconds).toBe(0)
      expect(initial.speedTrend).toEqual([])
    })
  })

  describe('computeMetrics', () => {
    it('computes comprehensive metrics accurately', () => {
      const essay = 'This is a well structured introductory paragraph.\n\nHere is the supporting second paragraph.'
      const result = computeMetrics({
        text: essay,
        charactersEntered: 150,
        charactersDeleted: 15,
        pasteCount: 1,
        charactersPasted: 25,
        totalElapsedSeconds: 120, // 2 minutes
        activeWritingSeconds: 90,  // 1.5 minutes
        wordTarget: 300,
      })

      expect(result.wordCount).toBe(13)
      expect(result.paragraphCount).toBe(2)
      expect(result.charactersEntered).toBe(150)
      expect(result.charactersDeleted).toBe(15)
      expect(result.pasteCount).toBe(1)
      expect(result.charactersPasted).toBe(25)
      expect(result.totalElapsedSeconds).toBe(120)
      expect(result.activeWritingSeconds).toBe(90)
      expect(result.idleSeconds).toBe(30)
      // 13 / 300 = ~4%
      expect(result.targetCompletionPercentage).toBe(4)
      // Composition WPM: 13 / 2 = 6.5 WPM
      expect(result.compositionWpm).toBe(6.5)
      // Gross WPM: (150 / 5) / 2 = 15 WPM
      expect(result.grossWpm).toBe(15)
    })
  })
})
