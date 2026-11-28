/**
 * Configurable Skill Widening Policy:
 * 0–15 seconds: ±15 WPM
 * 15–30 seconds: ±25 WPM
 * 30–45 seconds: ±40 WPM
 * After 45 seconds: ±60 WPM
 */
export function getPermittedSkillDelta(searchDurationMs: number): number {
  const seconds = searchDurationMs / 1000
  if (seconds < 15) return 15
  if (seconds < 30) return 25
  if (seconds < 45) return 40
  return 60
}

export function arePreferencesCompatible(
  prefA: { preferredLength?: string; preferredCategory?: string; broadMatching?: boolean },
  prefB: { preferredLength?: string; preferredCategory?: string; broadMatching?: boolean },
): boolean {
  if (prefA.broadMatching || prefB.broadMatching) return true

  // If both have preferred length, check match
  if (prefA.preferredLength && prefB.preferredLength && prefA.preferredLength !== prefB.preferredLength) {
    return false
  }

  // Categories are soft preferences, but if explicitly set and not broad, prefer same
  return true
}
