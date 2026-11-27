import type { WritingMetricsData } from '../types/writing.types'
import { SpeedTrendChart } from './SpeedTrendChart'

interface WritingMetricsPanelProps {
  metrics: WritingMetricsData
  wordTarget: number
  compact?: boolean
  showChart?: boolean
}

export function WritingMetricsPanel({
  metrics,
  wordTarget,
  compact = false,
  showChart = true,
}: WritingMetricsPanelProps) {
  const formatSeconds = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}m ${s}s`
  }

  const targetPercentage = wordTarget > 0 ? Math.min(100, Math.round((metrics.wordCount / wordTarget) * 100)) : 100

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-subtle bg-surface p-4">
      {/* Progress towards target */}
      <div>
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-muted">Word Target</span>
          <span className="font-mono font-semibold text-white">
            <span className="text-lime">{metrics.wordCount}</span> / {wordTarget} words
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full bg-lime transition-all duration-300"
            style={{ width: `${targetPercentage}%` }}
          />
        </div>
      </div>

      {/* Numerical Stats Grid */}
      <div className={`grid gap-3 ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
        <div className="rounded border border-subtle bg-surface-elevated/40 p-2.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-muted">
            Composition WPM
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-white">
            {metrics.compositionWpm}
          </p>
          <span className="text-[10px] text-muted">Essay words / total time</span>
        </div>

        <div className="rounded border border-subtle bg-surface-elevated/40 p-2.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-muted">
            Gross Typing WPM
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-white">
            {metrics.grossWpm}
          </p>
          <span className="text-[10px] text-muted">Keystrokes / 5 / time</span>
        </div>

        <div className="rounded border border-subtle bg-surface-elevated/40 p-2.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-muted">
            Active Writing
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-lime">
            {formatSeconds(metrics.activeWritingSeconds)}
          </p>
          <span className="text-[10px] text-muted">Excludes idle pauses</span>
        </div>

        <div className="rounded border border-subtle bg-surface-elevated/40 p-2.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-muted">
            Idle Time
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-muted">
            {formatSeconds(metrics.idleSeconds)}
          </p>
          <span className="text-[10px] text-muted">Thinking & planning</span>
        </div>
      </div>

      {/* Optional speed trend */}
      {showChart && metrics.speedTrend && metrics.speedTrend.length > 1 && (
        <SpeedTrendChart data={metrics.speedTrend} height={85} />
      )}
    </div>
  )
}
