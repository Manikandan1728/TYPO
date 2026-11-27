/**
 * Compares two strings using common prefix and common suffix matching
 * to accurately determine the exact number of characters added and deleted.
 * Correctly accounts for character insertions, backspaces, range selections,
 * replacements, and paste operations.
 */
export function calculateTextDiff(prev: string, next: string): { added: number; deleted: number } {
  if (prev === next) {
    return { added: 0, deleted: 0 }
  }
  if (!prev) {
    return { added: next.length, deleted: 0 }
  }
  if (!next) {
    return { added: 0, deleted: prev.length }
  }

  let start = 0
  const minLength = Math.min(prev.length, next.length)

  // Find common prefix
  while (start < minLength && prev[start] === next[start]) {
    start++
  }

  // Find common suffix (bounded so it doesn't overlap with start)
  let prevEnd = prev.length - 1
  let nextEnd = next.length - 1

  while (prevEnd >= start && nextEnd >= start && prev[prevEnd] === next[nextEnd]) {
    prevEnd--
    nextEnd--
  }

  const deleted = Math.max(0, prevEnd - start + 1)
  const added = Math.max(0, nextEnd - start + 1)

  return { added, deleted }
}
