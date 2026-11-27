interface SessionTimerProps {
  remainingSeconds: number
  totalElapsedSeconds: number
  isUntimed: boolean
  isExpired: boolean
  isPaused: boolean
  strictMode: boolean
  onPause: () => void
  onResume: () => void
}

export function SessionTimer({
  remainingSeconds,
  totalElapsedSeconds,
  isUntimed,
  isExpired,
  isPaused,
  strictMode,
  onPause,
  onResume,
}: SessionTimerProps) {
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const isLowTime = !isUntimed && remainingSeconds <= 120 && remainingSeconds > 0

  return (
    <div className="flex items-center gap-3 rounded-lg border border-subtle bg-surface px-4 py-2">
      <div className="flex flex-col">
        <span className="text-[10px] font-mono uppercase tracking-wider text-muted">
          {isUntimed ? 'Elapsed Time' : 'Time Remaining'}
        </span>
        <div className="flex items-center gap-2">
          <span
            className={`font-mono text-xl font-bold tracking-tight sm:text-2xl ${
              isExpired
                ? 'text-red-400 animate-pulse'
                : isLowTime
                ? 'text-amber-300 animate-pulse'
                : 'text-white'
            }`}
          >
            {isUntimed ? formatTime(totalElapsedSeconds) : formatTime(remainingSeconds)}
          </span>
          {isUntimed && (
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-mono text-muted">
              Untimed
            </span>
          )}
          {isPaused && (
            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-mono text-amber-300">
              Paused
            </span>
          )}
          {isExpired && (
            <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-mono text-red-300">
              Expired
            </span>
          )}
        </div>
      </div>

      {/* Control buttons */}
      <div className="ml-auto flex items-center gap-2">
        {!isExpired && (
          isPaused ? (
            <button
              type="button"
              onClick={onResume}
              className="inline-flex items-center gap-1.5 rounded-md border border-lime/40 bg-lime/10 px-3 py-1.5 text-xs font-semibold text-lime transition-all hover:bg-lime/20"
              title="Resume writing session"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              <span>Resume</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={strictMode}
              onClick={onPause}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-all ${
                strictMode
                  ? 'border-subtle text-muted/40 cursor-not-allowed opacity-50'
                  : 'border-subtle bg-surface-elevated text-muted hover:border-muted hover:text-white'
              }`}
              title={strictMode ? 'Pausing is disabled in strict exam practice' : 'Pause session'}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" />
                <rect x="14" y="4" width="4" height="16" />
              </svg>
              <span>{strictMode ? 'Strict' : 'Pause'}</span>
            </button>
          )
        )}
      </div>
    </div>
  )
}
