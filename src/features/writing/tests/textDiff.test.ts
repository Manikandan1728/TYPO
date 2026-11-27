import { describe, it, expect } from 'vitest'
import { calculateTextDiff } from '../utils/textDiff'

describe('Text Diff Algorithm', () => {
  it('returns zero for identical strings', () => {
    expect(calculateTextDiff('hello world', 'hello world')).toEqual({ added: 0, deleted: 0 })
    expect(calculateTextDiff('', '')).toEqual({ added: 0, deleted: 0 })
  })

  it('detects simple character insertion', () => {
    expect(calculateTextDiff('hello', 'hello ')).toEqual({ added: 1, deleted: 0 })
    expect(calculateTextDiff('hello', 'hello world')).toEqual({ added: 6, deleted: 0 })
  })

  it('detects simple backspace or character deletion', () => {
    expect(calculateTextDiff('hello world', 'hello worl')).toEqual({ added: 0, deleted: 1 })
    expect(calculateTextDiff('hello world', 'hello')).toEqual({ added: 0, deleted: 6 })
  })

  it('detects middle text insertion', () => {
    expect(calculateTextDiff('ac', 'abc')).toEqual({ added: 1, deleted: 0 })
    expect(calculateTextDiff('start end', 'start middle end')).toEqual({ added: 7, deleted: 0 })
  })

  it('detects middle text deletion', () => {
    expect(calculateTextDiff('start middle end', 'start end')).toEqual({ added: 0, deleted: 7 })
  })

  it('accurately parses selection range replacement (e.g. replacing 10 chars with 4 chars)', () => {
    // "The quick brown fox" -> select "brown" (5 chars) and replace with "red" (3 chars)
    const diff = calculateTextDiff('The quick brown fox', 'The quick red fox')
    expect(diff.deleted).toBe(5)
    expect(diff.added).toBe(3)
  })

  it('handles clearing all text', () => {
    expect(calculateTextDiff('Everything will be deleted', '')).toEqual({ added: 0, deleted: 26 })
  })

  it('handles pasting into an empty editor', () => {
    expect(calculateTextDiff('', 'Newly pasted paragraph content.')).toEqual({ added: 31, deleted: 0 })
  })
})
