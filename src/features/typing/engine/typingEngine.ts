import type {
  CharacterState,
  ErrorPolicy,
  KeystrokeEvent,
  WordProgress,
} from '../types/typing.types'

export interface TypingEngineState {
  readonly passageText: string
  readonly words: readonly WordProgress[]
  readonly characterStates: readonly CharacterState[]
  readonly typedCharacters: readonly (string | undefined)[]
  readonly cursorIndex: number
  readonly currentWordIndex: number
  readonly totalInputs: number
  readonly correctInputs: number
  readonly incorrectInputs: number
  readonly correctedErrors: number
  readonly uncorrectedErrors: number
  readonly keystrokes: readonly KeystrokeEvent[]
  readonly isComplete: boolean
  readonly errorPolicy: ErrorPolicy
  readonly strictBlocked: boolean
}

/**
 * Split passage text into words preserving word boundaries and characters.
 */
export function buildWordsFromText(text: string): WordProgress[] {
  const words: WordProgress[] = []
  const wordTokens = text.split(' ')

  let charOffset = 0
  for (let w = 0; w < wordTokens.length; w++) {
    const token = wordTokens[w]
    const chars = []

    for (let c = 0; c < token.length; c++) {
      chars.push({
        char: token[c],
        state: 'untyped' as CharacterState,
      })
    }

    // Include the trailing space character if not the final word
    if (w < wordTokens.length - 1) {
      chars.push({
        char: ' ',
        state: 'untyped' as CharacterState,
      })
    }

    words.push({
      wordIndex: w,
      characters: chars,
      originalWord: token,
      isCompleted: false,
      hasErrors: false,
    })

    charOffset += chars.length
  }

  return words
}

/**
 * Initializes a fresh typing state for a given passage text.
 */
export function createInitialTypingState(
  passageText: string,
  errorPolicy: ErrorPolicy = 'practice'
): TypingEngineState {
  const normalized = passageText.trim().replace(/\r\n/g, '\n')
  const charStates = new Array<CharacterState>(normalized.length).fill('untyped')
  const typedChars = new Array<string | undefined>(normalized.length).fill(undefined)
  const words = buildWordsFromText(normalized)

  return {
    passageText: normalized,
    words,
    characterStates: charStates,
    typedCharacters: typedChars,
    cursorIndex: 0,
    currentWordIndex: 0,
    totalInputs: 0,
    correctInputs: 0,
    incorrectInputs: 0,
    correctedErrors: 0,
    uncorrectedErrors: 0,
    keystrokes: [],
    isComplete: false,
    errorPolicy,
    strictBlocked: false,
  }
}

/**
 * Process a single keystroke event against the current typing state.
 * Returns a new immutable state.
 */
export function processKeystroke(
  state: TypingEngineState,
  key: string,
  timestamp: number
): TypingEngineState {
  if (state.isComplete) {
    return state
  }

  // Handle Backspace
  if (key === 'Backspace') {
    return handleBackspace(state, timestamp)
  }

  // Ignore non-printable control keys (e.g. Shift, Control, Alt, Meta, CapsLock, Tab, Arrow keys)
  if (key.length > 1) {
    return state
  }

  // Handle character input
  return handleCharacterInput(state, key, timestamp)
}

function handleBackspace(state: TypingEngineState, timestamp: number): TypingEngineState {
  if (state.cursorIndex === 0) {
    return state
  }

  const prevIndex = state.cursorIndex - 1
  const prevCharState = state.characterStates[prevIndex]
  const wasError = prevCharState === 'incorrect'

  const nextCharStates = [...state.characterStates]
  const nextTypedChars = [...state.typedCharacters]

  nextCharStates[prevIndex] = wasError ? 'corrected' : 'untyped'
  nextTypedChars[prevIndex] = undefined

  const uncorrectedErrors = Math.max(0, state.uncorrectedErrors - (wasError ? 1 : 0))
  const correctedErrors = state.correctedErrors + (wasError ? 1 : 0)

  // Recalculate word index
  let newWordIndex = 0
  let count = 0
  for (let w = 0; w < state.words.length; w++) {
    count += state.words[w].characters.length
    if (prevIndex < count) {
      newWordIndex = w
      break
    }
  }

  const newWords = state.words.map((w, idx) => {
    if (idx === newWordIndex) {
      const updatedChars = w.characters.map((c, cIdx) => {
        let globalIndex = 0
        for (let i = 0; i < idx; i++) {
          globalIndex += state.words[i].characters.length
        }
        globalIndex += cIdx
        return {
          ...c,
          state: nextCharStates[globalIndex] ?? 'untyped',
          typedChar: nextTypedChars[globalIndex],
        }
      })
      const hasErrors = updatedChars.some((c) => c.state === 'incorrect')
      return {
        ...w,
        characters: updatedChars,
        isCompleted: false,
        hasErrors,
      }
    }
    return w
  })

  const keystroke: KeystrokeEvent = {
    key: 'Backspace',
    expectedChar: state.passageText[prevIndex] ?? '',
    timestamp,
    isCorrect: true,
    isBackspace: true,
    cursorIndex: prevIndex,
  }

  return {
    ...state,
    words: newWords,
    characterStates: nextCharStates,
    typedCharacters: nextTypedChars,
    cursorIndex: prevIndex,
    currentWordIndex: newWordIndex,
    uncorrectedErrors,
    correctedErrors,
    strictBlocked: false,
    keystrokes: [...state.keystrokes, keystroke],
  }
}

function handleCharacterInput(
  state: TypingEngineState,
  key: string,
  timestamp: number
): TypingEngineState {
  if (state.cursorIndex >= state.passageText.length) {
    return state
  }

  // If in strict_race mode and currently blocked on an incorrect char, reject further typing
  if (state.errorPolicy === 'strict_race' && state.strictBlocked) {
    return state
  }

  const expectedChar = state.passageText[state.cursorIndex]
  const isCorrect = key === expectedChar

  const nextCharStates = [...state.characterStates]
  const nextTypedChars = [...state.typedCharacters]

  nextTypedChars[state.cursorIndex] = key

  let nextCursorIndex = state.cursorIndex
  let strictBlocked = false

  if (isCorrect) {
    nextCharStates[state.cursorIndex] = 'correct'
    nextCursorIndex = state.cursorIndex + 1
  } else {
    nextCharStates[state.cursorIndex] = 'incorrect'
    if (state.errorPolicy === 'strict_race') {
      // In strict mode, advance cursor by 1 but block until corrected, or remain on char
      strictBlocked = true
      nextCursorIndex = state.cursorIndex + 1
    } else {
      // In practice mode, advance cursor anyway
      nextCursorIndex = state.cursorIndex + 1
    }
  }

  const totalInputs = state.totalInputs + 1
  const correctInputs = state.correctInputs + (isCorrect ? 1 : 0)
  const incorrectInputs = state.incorrectInputs + (isCorrect ? 0 : 1)
  const uncorrectedErrors = state.uncorrectedErrors + (isCorrect ? 0 : 1)

  // Calculate if passage complete
  const isComplete = nextCursorIndex >= state.passageText.length && (!strictBlocked || isCorrect)

  // Determine current word index
  let newWordIndex = state.currentWordIndex
  let accumulated = 0
  for (let w = 0; w < state.words.length; w++) {
    accumulated += state.words[w].characters.length
    if (nextCursorIndex < accumulated) {
      newWordIndex = w
      break
    }
  }

  // Update words progress
  const newWords = state.words.map((w, idx) => {
    if (idx === state.currentWordIndex || idx === newWordIndex) {
      let wordStartGlobal = 0
      for (let i = 0; i < idx; i++) {
        wordStartGlobal += state.words[i].characters.length
      }
      const updatedChars = w.characters.map((c, cIdx) => {
        const globalIdx = wordStartGlobal + cIdx
        return {
          ...c,
          state: nextCharStates[globalIdx] ?? 'untyped',
          typedChar: nextTypedChars[globalIdx],
        }
      })
      const isWordCompleted =
        nextCursorIndex >= wordStartGlobal + w.characters.length
      const hasErrors = updatedChars.some((c) => c.state === 'incorrect')

      return {
        ...w,
        characters: updatedChars,
        isCompleted: isWordCompleted,
        hasErrors,
      }
    }
    return w
  })

  const keystroke: KeystrokeEvent = {
    key,
    expectedChar,
    timestamp,
    isCorrect,
    isBackspace: false,
    cursorIndex: state.cursorIndex,
  }

  return {
    ...state,
    words: newWords,
    characterStates: nextCharStates,
    typedCharacters: nextTypedChars,
    cursorIndex: nextCursorIndex,
    currentWordIndex: newWordIndex,
    totalInputs,
    correctInputs,
    incorrectInputs,
    uncorrectedErrors,
    strictBlocked,
    isComplete,
    keystrokes: [...state.keystrokes, keystroke],
  }
}
