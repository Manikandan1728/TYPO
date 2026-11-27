import { describe, it, expect } from 'vitest'
import {
  canTransition,
  canPause,
  canResume,
  canSubmit,
} from '../engine/sessionEngine'

describe('Writing Session State Machine Engine', () => {
  describe('canTransition', () => {
    it('allows valid state transitions', () => {
      expect(canTransition('idle', 'configured')).toBe(true)
      expect(canTransition('configured', 'ready')).toBe(true)
      expect(canTransition('ready', 'running')).toBe(true)
      expect(canTransition('running', 'paused')).toBe(true)
      expect(canTransition('paused', 'running')).toBe(true)
      expect(canTransition('running', 'time_expired')).toBe(true)
      expect(canTransition('running', 'submitted')).toBe(true)
      expect(canTransition('paused', 'submitted')).toBe(true)
      expect(canTransition('time_expired', 'submitted')).toBe(true)
      expect(canTransition('submitted', 'idle')).toBe(true)
    })

    it('rejects invalid state transitions', () => {
      expect(canTransition('idle', 'running')).toBe(false)
      expect(canTransition('idle', 'submitted')).toBe(false)
      expect(canTransition('submitted', 'running')).toBe(false)
      expect(canTransition('time_expired', 'running')).toBe(false)
    })
  })

  describe('canPause', () => {
    it('allows pausing when running and strictMode is false', () => {
      expect(canPause('running', false)).toBe(true)
    })

    it('disallows pausing when strictMode is true (strict exam practice)', () => {
      expect(canPause('running', true)).toBe(false)
    })

    it('disallows pausing in non-running states', () => {
      expect(canPause('idle', false)).toBe(false)
      expect(canPause('paused', false)).toBe(false)
      expect(canPause('time_expired', false)).toBe(false)
      expect(canPause('submitted', false)).toBe(false)
    })
  })

  describe('canResume', () => {
    it('allows resuming only when paused', () => {
      expect(canResume('paused')).toBe(true)
      expect(canResume('running')).toBe(false)
      expect(canResume('idle')).toBe(false)
    })
  })

  describe('canSubmit', () => {
    it('rejects submission for non-active states', () => {
      const res = canSubmit('idle', 'Some long essay text...')
      expect(res.canSubmit).toBe(false)
      expect(res.error).toBeDefined()
    })

    it('rejects submission for empty essay content', () => {
      const res1 = canSubmit('running', '')
      expect(res1.canSubmit).toBe(false)
      expect(res1.error).toContain('Empty essays cannot be submitted')

      const res2 = canSubmit('running', '   \n\t   ')
      expect(res2.canSubmit).toBe(false)
    })

    it('provides warning for very brief essays (< 20 words)', () => {
      const shortText = 'This is a very short unfinished thought.'
      const res = canSubmit('running', shortText)
      expect(res.canSubmit).toBe(true)
      expect(res.warning).toContain('Your essay is very brief')
    })

    it('permits clean submission for substantial essays', () => {
      const fullText = `Artificial intelligence presents unprecedented opportunities and profound dilemmas.
In modern education, automation must be balanced with foundational human critical thinking.
When students compose essays, they develop structured synthesis and articulate argumentation.
This paragraph brings the total word count comfortably past the threshold.`
      const res = canSubmit('running', fullText)
      expect(res.canSubmit).toBe(true)
      expect(res.warning).toBeUndefined()
      expect(res.error).toBeUndefined()
    })
  })
})
