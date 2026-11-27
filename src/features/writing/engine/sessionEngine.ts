import type { SessionState } from '../types/writing.types'

/**
 * Deterministic Session State Machine.
 *
 * Defines valid transitions and guards against invalid operations:
 * - Duplicate submissions
 * - Modifying expired sessions
 * - Pausing when strict mode is active
 * - Transitioning from terminal states
 */

export const VALID_TRANSITIONS: Record<SessionState, readonly SessionState[]> = {
  idle: ['configured'],
  configured: ['ready', 'idle'],
  ready: ['running', 'configured', 'abandoned'],
  running: ['paused', 'time_expired', 'submitted', 'abandoned'],
  paused: ['running', 'submitted', 'abandoned'],
  time_expired: ['submitted', 'abandoned'],
  submitted: ['idle', 'configured'], // Terminal: allows starting fresh
  abandoned: ['idle', 'configured'], // Terminal: allows restarting
}

/**
 * Checks whether a state transition is permitted.
 */
export function canTransition(from: SessionState, to: SessionState): boolean {
  const allowed = VALID_TRANSITIONS[from]
  return allowed ? allowed.includes(to) : false
}

/**
 * Validates whether pausing is allowed.
 * Pausing is disabled when strictMode is enabled or state is not running.
 */
export function canPause(state: SessionState, strictMode: boolean): boolean {
  if (strictMode) return false
  return state === 'running'
}

/**
 * Validates whether resuming is allowed.
 */
export function canResume(state: SessionState): boolean {
  return state === 'paused'
}

/**
 * Validates whether an essay can be submitted.
 */
export function canSubmit(state: SessionState, text: string): {
  canSubmit: boolean
  warning?: string
  error?: string
} {
  if (state !== 'running' && state !== 'paused' && state !== 'time_expired') {
    return {
      canSubmit: false,
      error: 'Cannot submit a session that is not active or completed.',
    }
  }

  const trimmed = text.trim()
  if (trimmed.length === 0) {
    return {
      canSubmit: false,
      error: 'Please write your essay before submitting. Empty essays cannot be submitted.',
    }
  }

  const wordCount = trimmed.split(/\s+/).filter(Boolean).length
  if (wordCount < 20) {
    return {
      canSubmit: true,
      warning: `Your essay is very brief (${wordCount} words). Are you sure you want to finish and submit now?`,
    }
  }

  return { canSubmit: true }
}
