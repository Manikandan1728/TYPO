import type { TypingEngineState } from '../engine/typingEngine'
import { computeTypingMetrics } from '../engine/typingMetrics'
import type { TypingSessionConfig, TypingSessionStatus } from '../types/typing.types'

interface TypingMetricsHeaderProps {
  readonly engineState: TypingEngineState
  readonly elapsedSeconds: number
  readonly status?: TypingSessionStatus
  readonly config: TypingSessionConfig
  readonly totalChars: number
}

export function TypingMetricsHeader({
  engineState,
  elapsedSeconds,
  config,
  totalChars,
}: TypingMetricsHeaderProps) {
  const metrics = computeTypingMetrics(engineState, elapsedSeconds)
  const isRacing = config.mode === 'race'

  // Time remaining or elapsed
  let timeDisplay = `${Math.floor(elapsedSeconds)}s`
  if (config.mode === 'time' && config.timeLimitSeconds) {
    const remaining = Math.max(0, Math.ceil(config.timeLimitSeconds - elapsedSeconds))
    timeDisplay = `${remaining}s`
  }

  const progressPercent =
    totalChars > 0
      ? Math.min(100, Math.round((engineState.cursorIndex / totalChars) * 100))
      : 0

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* WPM Display */}
        <div className="flex flex-col rounded-xl border border-subtle bg-surface p-3 text-center shadow-md">
          <span className="font-display text-[10px] font-semibold uppercase tracking-widest text-muted">
            Speed
          </span>
          <div className="mt-1 flex items-baseline justify-center gap-1">
            <span className="font-mono text-3xl font-black text-lime">
              {metrics.correctWpm}
            </span>
            <span className="font-mono text-xs text-muted">WPM</span>
          </div>
        </div>

        {/* Accuracy Display */}
        <div className="flex flex-col rounded-xl border border-subtle bg-surface p-3 text-center shadow-md">
          <span className="font-display text-[10px] font-semibold uppercase tracking-widest text-muted">
            Accuracy
          </span>
          <div className="mt-1 flex items-baseline justify-center gap-1">
            <span className="font-mono text-3xl font-black text-white">
              {metrics.accuracyPercentage}
            </span>
            <span className="font-mono text-xs text-muted">%</span>
          </div>
        </div>

        {/* Time / Progress Display */}
        <div className="flex flex-col rounded-xl border border-subtle bg-surface p-3 text-center shadow-md">
          <span className="font-display text-[10px] font-semibold uppercase tracking-widest text-muted">
            {config.mode === 'time' ? 'Time Remaining' : 'Elapsed'}
          </span>
          <div className="mt-1 flex items-baseline justify-center gap-1">
            <span className="font-mono text-3xl font-black text-white">
              {timeDisplay}
            </span>
          </div>
        </div>

        {/* Errors / Progress */}
        <div className="flex flex-col rounded-xl border border-subtle bg-surface p-3 text-center shadow-md">
          <span className="font-display text-[10px] font-semibold uppercase tracking-widest text-muted">
            {isRacing ? 'Course Progress' : 'Uncorrected Errors'}
          </span>
          <div className="mt-1 flex items-baseline justify-center gap-1">
            {isRacing ? (
              <>
                <span className="font-mono text-3xl font-black text-white">
                  {progressPercent}
                </span>
                <span className="font-mono text-xs text-muted">%</span>
              </>
            ) : (
              <span
                className={`font-mono text-3xl font-black ${
                  metrics.uncorrectedMistakes > 0 ? 'text-rose-400' : 'text-muted'
                }`}
              >
                {metrics.uncorrectedMistakes}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Strict Race Correction Warning Banner */}
      {engineState.strictBlocked && (
        <div className="flex items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-950/40 px-3 py-1.5 text-xs text-rose-300 animate-pulse">
          <span className="font-bold">⚠️ MISTAKE DETECTED</span>
          <span>&bull;</span>
          <span>Press Backspace to correct your error and advance your vehicle</span>
        </div>
      )}
    </div>
  )
}
