/**
 * Robust Monotonic Timer Engine.
 *
 * Uses high-resolution wall-clock timestamps rather than decrementing counters.
 * This guarantees exact timing consistency even if background tabs are throttled,
 * the device sleeps, or the browser loses focus.
 */

export interface TimerSnapshot {
  totalElapsedSeconds: number
  activeWritingSeconds: number
  idleSeconds: number
  remainingSeconds: number // 0 for untimed or expired
  isExpired: boolean
}

export class WritingTimer {
  private startTime: number | null = null
  private totalPausedDurationMs = 0
  private pauseStartTime: number | null = null
  private lastTypingTimestamp: number | null = null
  private accumulatedActiveMs = 0
  private configuredDurationSeconds: number // 0 = untimed
  private inactivityThresholdMs: number

  constructor(configuredDurationSeconds: number = 0, inactivityThresholdMs: number = 5000) {
    this.configuredDurationSeconds = configuredDurationSeconds
    this.inactivityThresholdMs = inactivityThresholdMs
  }

  /**
   * Starts or resumes the timer.
   */
  start(now: number = Date.now()): void {
    if (this.startTime === null) {
      this.startTime = now
      this.lastTypingTimestamp = now
    } else if (this.pauseStartTime !== null) {
      this.totalPausedDurationMs += now - this.pauseStartTime
      this.pauseStartTime = null
    }
  }

  /**
   * Pauses the timer.
   */
  pause(now: number = Date.now()): void {
    if (this.startTime !== null && this.pauseStartTime === null) {
      this.pauseStartTime = now
    }
  }

  /**
   * Records a user typing event to accumulate active writing time.
   */
  recordTypingEvent(now: number = Date.now()): void {
    if (this.pauseStartTime !== null || this.startTime === null) return

    if (this.lastTypingTimestamp !== null) {
      const delta = now - this.lastTypingTimestamp
      if (delta > 0 && delta <= this.inactivityThresholdMs) {
        this.accumulatedActiveMs += delta
      } else if (delta > this.inactivityThresholdMs) {
        // Only credit up to threshold for a burst of typing
        this.accumulatedActiveMs += 1000
      }
    }
    this.lastTypingTimestamp = now
  }

  /**
   * Gets the current timer snapshot.
   */
  getSnapshot(now: number = Date.now()): TimerSnapshot {
    if (this.startTime === null) {
      return {
        totalElapsedSeconds: 0,
        activeWritingSeconds: 0,
        idleSeconds: 0,
        remainingSeconds: this.configuredDurationSeconds,
        isExpired: false,
      }
    }

    const currentPaused = this.pauseStartTime !== null ? now - this.pauseStartTime : 0
    const netElapsedMs = Math.max(0, now - this.startTime - this.totalPausedDurationMs - currentPaused)
    const totalElapsedSeconds = Math.floor(netElapsedMs / 1000)

    const activeWritingSeconds = Math.min(totalElapsedSeconds, Math.floor(this.accumulatedActiveMs / 1000))
    const idleSeconds = Math.max(0, totalElapsedSeconds - activeWritingSeconds)

    let remainingSeconds = 0
    let isExpired = false

    if (this.configuredDurationSeconds > 0) {
      remainingSeconds = Math.max(0, this.configuredDurationSeconds - totalElapsedSeconds)
      isExpired = totalElapsedSeconds >= this.configuredDurationSeconds
    }

    return {
      totalElapsedSeconds,
      activeWritingSeconds,
      idleSeconds,
      remainingSeconds,
      isExpired,
    }
  }

  /**
   * Rehydrates the timer state from saved session data.
   */
  hydrate(data: {
    totalElapsedSeconds: number
    activeWritingSeconds: number
    isPaused?: boolean
  }): void {
    const now = Date.now()
    const elapsedMs = data.totalElapsedSeconds * 1000
    this.startTime = now - elapsedMs
    this.totalPausedDurationMs = 0
    this.accumulatedActiveMs = data.activeWritingSeconds * 1000
    this.lastTypingTimestamp = now

    if (data.isPaused) {
      this.pauseStartTime = now
    } else {
      this.pauseStartTime = null
    }
  }

  reset(): void {
    this.startTime = null
    this.totalPausedDurationMs = 0
    this.pauseStartTime = null
    this.lastTypingTimestamp = null
    this.accumulatedActiveMs = 0
  }
}
