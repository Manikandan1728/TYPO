import type { RaceStateSnapshot } from '../types/race.types'
import { RaceTrackVisualizer } from '../components/RaceTrackVisualizer'

interface RaceRendererFallbackProps {
  readonly snapshot: RaceStateSnapshot
  readonly reason?: string
  readonly onRetry3D?: () => void
}

export function RaceRendererFallback({
  snapshot,
  reason = 'Hardware acceleration or WebGL is not available.',
  onRetry3D,
}: RaceRendererFallbackProps) {
  return (
    <div className="flex flex-col gap-3">
      {/* Fallback Notice Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-2.5 text-xs text-amber-200">
        <div className="flex items-center gap-2">
          <span className="font-bold">2D High-Performance Mode Active:</span>
          <span>{reason}</span>
        </div>
        {onRetry3D && (
          <button
            type="button"
            onClick={onRetry3D}
            className="rounded-lg bg-amber-500/20 px-3 py-1 font-display text-xs font-semibold uppercase tracking-wider text-amber-300 hover:bg-amber-500/30 transition-colors"
          >
            Try 3D Mode
          </button>
        )}
      </div>

      {/* Verified 2D Track Visualizer */}
      <RaceTrackVisualizer snapshot={snapshot} />
    </div>
  )
}
