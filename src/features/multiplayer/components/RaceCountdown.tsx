import { useState, useEffect } from 'react'

interface RaceCountdownProps {
  officialStartAt: number
  serverTime: number
  onCountdownComplete?: () => void
}

export function RaceCountdown({
  officialStartAt,
  serverTime,
  onCountdownComplete,
}: RaceCountdownProps) {
  const [secondsRemaining, setSecondsRemaining] = useState<number>(() => {
    const diff = officialStartAt - serverTime
    return Math.max(1, Math.ceil(diff / 1000))
  })

  useEffect(() => {
    const interval = setInterval(() => {
      const remainingMs = officialStartAt - Date.now()
      const secs = Math.ceil(remainingMs / 1000)
      if (secs <= 0) {
        setSecondsRemaining(0)
        clearInterval(interval)
        if (onCountdownComplete) {
          onCountdownComplete()
        }
      } else {
        setSecondsRemaining(secs)
      }
    }, 100)

    return () => clearInterval(interval)
  }, [officialStartAt, onCountdownComplete])

  return (
    <div
      data-testid="race-countdown-overlay"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-midnight/90 backdrop-blur-md"
    >
      <div className="text-xs font-mono uppercase tracking-widest text-lime mb-4">
        Synchronized Grid Start
      </div>

      <div
        data-testid="countdown-number"
        className="text-8xl sm:text-9xl font-display font-black text-white animate-pulse"
      >
        {secondsRemaining > 0 ? secondsRemaining : 'GO!'}
      </div>

      <div className="mt-6 text-sm font-mono text-muted text-center max-w-sm">
        Keep fingers on home row. Inputs unlock at 0.00s.
      </div>
    </div>
  )
}
