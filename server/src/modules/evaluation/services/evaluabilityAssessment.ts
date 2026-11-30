/**
 * Content Evaluability Assessment (Phase 9.2)
 *
 * Deterministically verifies whether a submitted essay contains sufficient,
 * intelligible natural language to be evaluated against academic rubrics.
 * Distinguishes random keyboard mashing, repeated tokens, and empty submissions
 * from short but coherent writing.
 */

export type EvaluabilityStatus = 'evaluated' | 'insufficient_content' | 'non_evaluable' | 'evaluation_failed'

export interface EvaluabilityCheckResult {
  isEvaluable: boolean
  status: EvaluabilityStatus
  reason?: string
}

/**
 * Checks whether an individual token looks like random keyboard mashing.
 * Conservative: ignores numbers, valid punctuation, and short words <= 3 chars.
 */
function isGibberishToken(token: string): boolean {
  const cleaned = token.toLowerCase().replace(/[^a-z]/g, '')
  if (cleaned.length < 5) return false

  // Check 1: Vowel presence in words >= 5 characters (English has ~35-45% vowels; 0 vowels in 5+ letters is almost certainly gibberish, e.g. "asdfgh", "zxcvbnm", "qwrtyp")
  // Common valid vowel-less words: "rhythm", "crypt", "flyby", "glycyl", "lynx", "myrrh", "psych", "spry", "sync", "tryst", "wry"
  const validVowelless = new Set([
    'rhythm', 'rhythms', 'crypt', 'crypts', 'flyby', 'flybys', 'glycyl',
    'lynx', 'lynxes', 'myrrh', 'psych', 'spry', 'sync', 'syncs', 'tryst', 'trysts', 'wry', 'wryly', 'byrl', 'cwm'
  ])
  if (validVowelless.has(cleaned)) return false

  const vowelCount = (cleaned.match(/[aeiouy]/g) || []).length
  if (vowelCount === 0) return true

  // Check 2: Vowel ratio extreme (< 12% in words >= 7 chars, e.g. "bcdfghjkl")
  if (cleaned.length >= 7 && vowelCount / cleaned.length < 0.12) return true

  // Check 3: Identical character repetition >= 4 times (e.g. "aaaaa", "xxxxxx")
  if (/(.)\1{3,}/.test(cleaned)) return true

  // Check 4: Repeated 2-3 char patterns >= 3 times (e.g. "asdfasdfasdf", "abcabcabc")
  if (/(.{2,3})\1{2,}/.test(cleaned)) return true

  return false
}

/**
 * Evaluates the submission content before dispatching to LLM providers.
 */
export function assessContentEvaluability(essayText: string): EvaluabilityCheckResult {
  const trimmed = essayText.trim()

  // 1. Empty / whitespace-only submissions
  if (!trimmed) {
    return {
      isEvaluable: false,
      status: 'insufficient_content',
      reason: 'The submission is empty. Please write an essay response to receive an evaluation.',
    }
  }

  const tokens = trimmed.split(/\s+/).filter(Boolean)

  // 2. Insufficient length (< 5 words or < 20 characters)
  if (tokens.length < 5 || trimmed.length < 20) {
    return {
      isEvaluable: false,
      status: 'insufficient_content',
      reason: `The submission contains only ${tokens.length} word${tokens.length === 1 ? '' : 's'}. A minimum of 5 meaningful words is required for rubric evaluation.`,
    }
  }

  // 3. Check for excessive token repetition (e.g. "test test test test test test")
  const lowerTokens = tokens.map((t) => t.toLowerCase().replace(/[^a-z0-9]/g, '')).filter(Boolean)
  if (lowerTokens.length >= 6) {
    const uniqueTokens = new Set(lowerTokens)
    const uniqueRatio = uniqueTokens.size / lowerTokens.length
    if (uniqueRatio < 0.25) {
      return {
        isEvaluable: false,
        status: 'non_evaluable',
        reason: 'The submission consists predominantly of repeated words with no meaningful sentence structure.',
      }
    }
  }

  // 4. Check for predominantly random keyboard mashing / unintelligible tokens
  if (lowerTokens.length >= 4) {
    let gibberishCount = 0
    for (const t of lowerTokens) {
      if (isGibberishToken(t)) {
        gibberishCount++
      }
    }

    const gibberishRatio = gibberishCount / lowerTokens.length
    // If >= 50% of words are random gibberish, classify as non-evaluable
    if (gibberishRatio >= 0.5) {
      return {
        isEvaluable: false,
        status: 'non_evaluable',
        reason: 'The submission contains predominantly random keyboard characters and unintelligible text without coherent English syntax.',
      }
    }
  }

  // 5. Check for single continuous unspaced block
  if (tokens.length === 1 && trimmed.length > 30) {
    return {
      isEvaluable: false,
      status: 'non_evaluable',
      reason: 'The submission contains a single unspaced character block without recognizable word boundaries.',
    }
  }

  return {
    isEvaluable: true,
    status: 'evaluated',
  }
}
