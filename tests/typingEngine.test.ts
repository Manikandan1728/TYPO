import { describe, expect, it } from 'vitest'
import {
  createInitialTypingState,
  processKeystroke,
  buildWordsFromText,
} from '../src/features/typing/engine/typingEngine'

describe('Typing Engine (Pure Reducer)', () => {
  it('correctly builds words and character tokens from passage text', () => {
    const text = 'Clean code matters'
    const words = buildWordsFromText(text)
    expect(words).toHaveLength(3)
    expect(words[0].originalWord).toBe('Clean')
    expect(words[0].characters).toHaveLength(6) // 'Clean' + trailing space ' '
    expect(words[1].originalWord).toBe('code')
    expect(words[1].characters).toHaveLength(5) // 'code' + trailing space ' '
    expect(words[2].originalWord).toBe('matters')
    expect(words[2].characters).toHaveLength(7) // 'matters' (no trailing space)
  })

  it('initializes typing state with untyped characters and cursor at zero', () => {
    const state = createInitialTypingState('Speed and focus', 'practice')
    expect(state.passageText).toBe('Speed and focus')
    expect(state.cursorIndex).toBe(0)
    expect(state.characterStates.every((s) => s === 'untyped')).toBe(true)
    expect(state.totalInputs).toBe(0)
    expect(state.isComplete).toBe(false)
  })

  it('processes matching keystroke and marks character as correct', () => {
    let state = createInitialTypingState('Run', 'practice')
    state = processKeystroke(state, 'R', 1000)

    expect(state.cursorIndex).toBe(1)
    expect(state.characterStates[0]).toBe('correct')
    expect(state.totalInputs).toBe(1)
    expect(state.correctInputs).toBe(1)
    expect(state.incorrectInputs).toBe(0)
  })

  it('handles incorrect keystroke in practice mode by advancing and marking incorrect', () => {
    let state = createInitialTypingState('Run', 'practice')
    state = processKeystroke(state, 'X', 1000)

    expect(state.cursorIndex).toBe(1)
    expect(state.characterStates[0]).toBe('incorrect')
    expect(state.totalInputs).toBe(1)
    expect(state.correctInputs).toBe(0)
    expect(state.incorrectInputs).toBe(1)
    expect(state.uncorrectedErrors).toBe(1)
    expect(state.strictBlocked).toBe(false)
  })

  it('enforces strict error blocking in strict_race mode', () => {
    let state = createInitialTypingState('Run', 'strict_race')
    // Type incorrect letter 'X' instead of 'R'
    state = processKeystroke(state, 'X', 1000)

    expect(state.cursorIndex).toBe(1)
    expect(state.characterStates[0]).toBe('incorrect')
    expect(state.strictBlocked).toBe(true)

    // Attempting to type another character while strictBlocked should be rejected
    const blockedState = processKeystroke(state, 'u', 1100)
    expect(blockedState.cursorIndex).toBe(1) // Still at 1
    expect(blockedState.totalInputs).toBe(1) // No new input accepted

    // Pressing Backspace clears the block
    const fixedState = processKeystroke(blockedState, 'Backspace', 1200)
    expect(fixedState.cursorIndex).toBe(0)
    expect(fixedState.strictBlocked).toBe(false)
    expect(fixedState.characterStates[0]).toBe('corrected')
    expect(fixedState.correctedErrors).toBe(1)
  })

  it('handles backspace correctly and preserves boundaries without underflowing', () => {
    let state = createInitialTypingState('Go', 'practice')
    // Backspace at 0 does nothing
    state = processKeystroke(state, 'Backspace', 500)
    expect(state.cursorIndex).toBe(0)

    state = processKeystroke(state, 'G', 1000)
    expect(state.cursorIndex).toBe(1)

    state = processKeystroke(state, 'Backspace', 1200)
    expect(state.cursorIndex).toBe(0)
    expect(state.characterStates[0]).toBe('untyped')
  })

  it('ignores non-printable control keys such as Shift, Alt, Control', () => {
    let state = createInitialTypingState('Hello', 'practice')
    state = processKeystroke(state, 'Shift', 1000)
    state = processKeystroke(state, 'Control', 1050)
    state = processKeystroke(state, 'Alt', 1100)

    expect(state.cursorIndex).toBe(0)
    expect(state.totalInputs).toBe(0)
  })

  it('detects completion when the last character is typed correctly', () => {
    let state = createInitialTypingState('Hi', 'practice')
    state = processKeystroke(state, 'H', 1000)
    expect(state.isComplete).toBe(false)
    state = processKeystroke(state, 'i', 1200)
    expect(state.isComplete).toBe(true)
  })
})
