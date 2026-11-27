import { describe, it, expect } from 'vitest'
import { WritingTimer } from '../engine/timerEngine'

describe('Writing Timer Engine', () => {
  it('initializes with zero elapsed time', () => {
    const timer = new WritingTimer(600) // 10 minutes
    const snapshot = timer.getSnapshot()
    expect(snapshot.totalElapsedSeconds).toBe(0)
    expect(snapshot.activeWritingSeconds).toBe(0)
    expect(snapshot.remainingSeconds).toBe(600)
    expect(snapshot.isExpired).toBe(false)
  })

  it('measures monotonic elapsed time correctly', () => {
    const timer = new WritingTimer(600)
    const t0 = 1000000

    timer.start(t0)
    // 30 seconds later
    const s1 = timer.getSnapshot(t0 + 30000)
    expect(s1.totalElapsedSeconds).toBe(30)
    expect(s1.remainingSeconds).toBe(570)
  })

  it('handles pause and resume without losing paused duration', () => {
    const timer = new WritingTimer(600)
    const t0 = 1000000

    timer.start(t0)
    // Run for 20 seconds
    const tPause = t0 + 20000
    timer.pause(tPause)

    // Check during pause (10 seconds later, still should only be 20s elapsed)
    const sDuringPause = timer.getSnapshot(tPause + 10000)
    expect(sDuringPause.totalElapsedSeconds).toBe(20)

    // Resume 10 seconds later
    const tResume = tPause + 10000
    timer.start(tResume)

    // Run for another 15 seconds
    const sAfterResume = timer.getSnapshot(tResume + 15000)
    expect(sAfterResume.totalElapsedSeconds).toBe(35) // 20 + 15
    expect(sAfterResume.remainingSeconds).toBe(565)
  })

  it('detects timer expiry when duration is reached', () => {
    const timer = new WritingTimer(300) // 5 minutes
    const t0 = 1000000
    timer.start(t0)

    // 299 seconds
    const s1 = timer.getSnapshot(t0 + 299000)
    expect(s1.isExpired).toBe(false)
    expect(s1.remainingSeconds).toBe(1)

    // 300 seconds
    const s2 = timer.getSnapshot(t0 + 300000)
    expect(s2.isExpired).toBe(true)
    expect(s2.remainingSeconds).toBe(0)

    // 310 seconds (overtime)
    const s3 = timer.getSnapshot(t0 + 310000)
    expect(s3.isExpired).toBe(true)
    expect(s3.remainingSeconds).toBe(0)
  })

  it('supports untimed sessions (configuredDuration = 0)', () => {
    const timer = new WritingTimer(0) // Untimed
    const t0 = 1000000
    timer.start(t0)

    const s = timer.getSnapshot(t0 + 45000)
    expect(s.totalElapsedSeconds).toBe(45)
    expect(s.remainingSeconds).toBe(0)
    expect(s.isExpired).toBe(false)
  })

  it('accumulates active typing time and calculates idle time', () => {
    const timer = new WritingTimer(600, 5000) // 5s threshold
    const t0 = 1000000
    timer.start(t0)

    // Type at t0
    timer.recordTypingEvent(t0)
    // Type again at t0 + 2000 (2s active)
    timer.recordTypingEvent(t0 + 2000)
    // Type again at t0 + 4000 (2s active)
    timer.recordTypingEvent(t0 + 4000)

    // Snapshot at t0 + 10000 (10s total elapsed)
    const snapshot = timer.getSnapshot(t0 + 10000)
    expect(snapshot.totalElapsedSeconds).toBe(10)
    expect(snapshot.activeWritingSeconds).toBe(4)
    expect(snapshot.idleSeconds).toBe(6)
  })

  it('hydrates saved timer state safely', () => {
    const timer = new WritingTimer(600)
    timer.hydrate({
      totalElapsedSeconds: 120,
      activeWritingSeconds: 80,
      isPaused: true,
    })

    const snapshot = timer.getSnapshot()
    expect(snapshot.totalElapsedSeconds).toBe(120)
    expect(snapshot.activeWritingSeconds).toBe(80)
    expect(snapshot.remainingSeconds).toBe(480)
  })
})
