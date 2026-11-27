import { describe, expect, it } from 'vitest'
import {
  TYPING_PASSAGES,
  getPassageById,
  filterPassages,
  selectPassage,
  createMulberry32,
} from '../src/features/typing/data/passages'

describe('Typing Passage Library', () => {
  it('contains at least 100 curated, verified passages', () => {
    expect(TYPING_PASSAGES.length).toBeGreaterThanOrEqual(100)
    for (const p of TYPING_PASSAGES) {
      expect(p.id).toBeTruthy()
      expect(p.title).toBeTruthy()
      expect(p.author).toBeTruthy()
      expect(p.text.length).toBeGreaterThan(20)
      expect(p.wordCount).toBeGreaterThan(5)
      expect(p.characterCount).toBe(p.text.length)
      expect(p.isVerifiedPublicDomain).toBe(true)
    }
  })

  it('retrieves passage by id with fallback', () => {
    const first = TYPING_PASSAGES[0]
    expect(getPassageById(first.id).title).toBe(first.title)

    // Non-existent id returns first passage fallback safely
    const fallback = getPassageById('non-existent-xyz')
    expect(fallback).toBeDefined()
    expect(fallback.id).toBe(first.id)
  })

  it('filters passages by genre and lengthCategory', () => {
    const techPassages = filterPassages({ genre: 'technology' })
    expect(techPassages.length).toBeGreaterThan(0)
    expect(techPassages.every((p) => p.genre === 'technology')).toBe(true)

    const shortTech = filterPassages({ genre: 'technology', lengthCategory: 'short' })
    expect(shortTech.every((p) => p.genre === 'technology' && p.lengthCategory === 'short')).toBe(true)
  })

  it('seeded PRNG provides deterministic repeatable passage selection for fair competition', () => {
    const seed = 42891
    const p1 = selectPassage({ seed })
    const p2 = selectPassage({ seed })
    expect(p1.id).toBe(p2.id)

    const rngA = createMulberry32(12345)
    const rngB = createMulberry32(12345)
    expect(rngA()).toBe(rngB())
    expect(rngA()).toBe(rngB())
  })
})
