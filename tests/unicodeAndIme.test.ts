import { describe, it, expect } from 'vitest'
import { calculateTextDiff, getUnicodeLength } from '../src/features/writing/utils/textDiff'

describe('Unicode and IME Text Diffing', () => {
  it('correctly handles multi-byte emoji character additions and deletions', () => {
    const prev = 'Hello world'
    const next = 'Hello world 🚀✨'

    const diff = calculateTextDiff(prev, next)
    expect(diff.deleted).toBe(0)
    // ' 🚀✨' is 3 unicode code points: space, rocket, sparkles
    expect(diff.added).toBe(3)
  })

  it('correctly handles deletion of complex surrogate characters', () => {
    const prev = 'Wordpace 🏎️ fast'
    const next = 'Wordpace fast'

    const diff = calculateTextDiff(prev, next)
    expect(diff.added).toBe(0)
    expect(diff.deleted).toBeGreaterThan(0)
  })

  it('reports accurate unicode code point count via getUnicodeLength', () => {
    expect(getUnicodeLength('')).toBe(0)
    expect(getUnicodeLength('Wordpace')).toBe(8)
    // '🚀' is 2 UTF-16 code units but 1 Unicode code point
    expect('🚀'.length).toBe(2)
    expect(getUnicodeLength('🚀')).toBe(1)
    expect(getUnicodeLength('👋🏽')).toBe(2) // waving hand + skin tone modifier
  })

  it('handles multi-lingual Japanese / Chinese IME character sequences', () => {
    const prev = 'Wordpace '
    const next = 'Wordpace 素晴らしい' // 5 Japanese characters

    const diff = calculateTextDiff(prev, next)
    expect(diff.deleted).toBe(0)
    expect(diff.added).toBe(5)
  })
})
