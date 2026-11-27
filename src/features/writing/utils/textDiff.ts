/**
 * Computes the accurate code point / user-perceived character length
 * supporting multi-byte Unicode characters, emojis, and surrogate pairs.
 */
export function getUnicodeLength(str: string): number {
  if (!str) return 0
  // Array.from splits on Unicode code points rather than UTF-16 code units
  return Array.from(str).length
}

/**
 * Compares two strings using common prefix and common suffix matching
 * over Unicode code points to accurately determine characters added and deleted.
 * Correctly accounts for character insertions, backspaces, range selections,
 * replacements, paste operations, and surrogate pairs.
 */
export function calculateTextDiff(prev: string, next: string): { added: number; deleted: number } {
  if (prev === next) {
    return { added: 0, deleted: 0 }
  }
  if (!prev) {
    return { added: getUnicodeLength(next), deleted: 0 }
  }
  if (!next) {
    return { added: 0, deleted: getUnicodeLength(prev) }
  }

  const prevChars = Array.from(prev)
  const nextChars = Array.from(next)

  let start = 0
  const minLength = Math.min(prevChars.length, nextChars.length)

  // Find common prefix
  while (start < minLength && prevChars[start] === nextChars[start]) {
    start++
  }

  // Find common suffix (bounded so it doesn't overlap with start)
  let prevEnd = prevChars.length - 1
  let nextEnd = nextChars.length - 1

  while (prevEnd >= start && nextEnd >= start && prevChars[prevEnd] === nextChars[nextEnd]) {
    prevEnd--
    nextEnd--
  }

  const deleted = Math.max(0, prevEnd - start + 1)
  const added = Math.max(0, nextEnd - start + 1)

  return { added, deleted }
}
