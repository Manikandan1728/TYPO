import { describe, it, expect } from 'vitest'
import {
  countWords,
  countParagraphs,
  calculateTextStatistics,
} from '../utils/textStatistics'

describe('Text Statistics Utility', () => {
  describe('countWords', () => {
    it('returns 0 for empty or falsy strings', () => {
      expect(countWords('')).toBe(0)
      // @ts-expect-error testing invalid input safely
      expect(countWords(null)).toBe(0)
      // @ts-expect-error testing invalid input safely
      expect(countWords(undefined)).toBe(0)
    })

    it('returns 0 for whitespace-only strings', () => {
      expect(countWords('   ')).toBe(0)
      expect(countWords('\n\n\t  \r  ')).toBe(0)
    })

    it('counts single and multiple words accurately', () => {
      expect(countWords('word')).toBe(1)
      expect(countWords('The quick brown fox jumps over the lazy dog')).toBe(9)
    })

    it('handles multiple consecutive spaces, tabs, and newlines', () => {
      expect(countWords('  first    second   \t\n  third   ')).toBe(3)
    })

    it('counts words with punctuation properly', () => {
      expect(countWords('Hello, world! How is everything?')).toBe(5)
      expect(countWords('"Quoted text," she said, "is important."')).toBe(6)
    })

    it('handles numbers and alphanumeric tokens', () => {
      expect(countWords('In 2026, technology evolved by 100%.')).toBe(6)
    })
  })

  describe('countParagraphs', () => {
    it('returns 0 for empty or whitespace-only text', () => {
      expect(countParagraphs('')).toBe(0)
      expect(countParagraphs('   \n\n   ')).toBe(0)
    })

    it('counts single paragraph without newlines', () => {
      expect(countParagraphs('Just one paragraph of text here.')).toBe(1)
    })

    it('counts multiple paragraphs separated by single or multiple newlines', () => {
      const text = `First paragraph here.

Second paragraph here after blank line.


Third paragraph after multiple blank lines.`
      expect(countParagraphs(text)).toBe(3)
    })

    it('ignores leading and trailing newlines', () => {
      const text = '\n\nParagraph one.\n\nParagraph two.\n\n'
      expect(countParagraphs(text)).toBe(2)
    })
  })

  describe('calculateTextStatistics', () => {
    it('returns all zeros for empty text', () => {
      const stats = calculateTextStatistics('')
      expect(stats.wordCount).toBe(0)
      expect(stats.characterCount).toBe(0)
      expect(stats.characterCountNoSpaces).toBe(0)
      expect(stats.paragraphCount).toBe(0)
      expect(stats.estimatedReadingTimeSeconds).toBe(0)
    })

    it('calculates full statistics correctly for representative text', () => {
      const text = 'Hello world.\n\nSecond line.'
      const stats = calculateTextStatistics(text)
      expect(stats.wordCount).toBe(4)
      expect(stats.characterCount).toBe(text.length)
      expect(stats.characterCountNoSpaces).toBe(text.replace(/\s/g, '').length)
      expect(stats.paragraphCount).toBe(2)
      expect(stats.estimatedReadingTimeSeconds).toBeGreaterThanOrEqual(1)
    })
  })
})
