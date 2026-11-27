/**
 * Text statistics calculation utilities.
 * Handles diverse edge cases: empty strings, multiple consecutive whitespaces,
 * non-breaking spaces, newlines, and punctuation.
 */

export interface TextStatistics {
  wordCount: number
  characterCount: number
  characterCountNoSpaces: number
  paragraphCount: number
  estimatedReadingTimeSeconds: number
}

/**
 * Counts words precisely by matching non-whitespace character clusters.
 * Handles edge cases like tabs, multiple spaces, newlines, and unicode punctuation.
 */
export function countWords(text: string): number {
  if (!text || typeof text !== 'string') return 0
  const trimmed = text.trim()
  if (trimmed.length === 0) return 0
  // Match contiguous non-whitespace sequences
  const matches = trimmed.match(/\S+/g)
  return matches ? matches.length : 0
}

/**
 * Counts non-empty paragraphs separated by one or more newline breaks.
 */
export function countParagraphs(text: string): number {
  if (!text || typeof text !== 'string') return 0
  const trimmed = text.trim()
  if (trimmed.length === 0) return 0
  const paragraphs = trimmed
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
  return paragraphs.length
}

/**
 * Computes full text statistics for a given text.
 */
export function calculateTextStatistics(text: string): TextStatistics {
  if (!text) {
    return {
      wordCount: 0,
      characterCount: 0,
      characterCountNoSpaces: 0,
      paragraphCount: 0,
      estimatedReadingTimeSeconds: 0,
    }
  }

  const wordCount = countWords(text)
  const characterCount = text.length
  const characterCountNoSpaces = text.replace(/\s/g, '').length
  const paragraphCount = countParagraphs(text)
  // Assuming average reading speed of 200 wpm (3.33 words/sec)
  const estimatedReadingTimeSeconds = Math.ceil((wordCount / 200) * 60)

  return {
    wordCount,
    characterCount,
    characterCountNoSpaces,
    paragraphCount,
    estimatedReadingTimeSeconds,
  }
}
