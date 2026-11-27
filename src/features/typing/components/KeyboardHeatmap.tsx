import type { CharacterWeakness } from '../types/typing.types'

interface KeyboardHeatmapProps {
  readonly weaknesses: Record<string, CharacterWeakness>
}

const KEYBOARD_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
]

export function KeyboardHeatmap({ weaknesses }: KeyboardHeatmapProps) {
  // Identify the top 3 weakest keys with at least 2 attempts
  const weakKeys = Object.values(weaknesses)
    .filter((w) => w.totalAttempts >= 2 && w.errorRate > 0.05)
    .sort((a, b) => b.errorRate - a.errorRate)
    .slice(0, 3)

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-subtle bg-surface p-4 shadow-xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-display text-xs font-semibold uppercase tracking-wider text-white">
            Keyboard Accuracy Heatmap
          </span>
          <span className="rounded bg-white/5 px-2 py-0.5 font-mono text-[10px] text-muted">
            QWERTY Error Analysis
          </span>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 font-mono text-[10px] text-muted">
          <div className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-surfaceElevated border border-subtle" />
            <span>Accurate</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-amber-500/30 border border-amber-500/40" />
            <span>Moderate</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-rose-500/40 border border-rose-500/50" />
            <span>Weak (&gt;15%)</span>
          </div>
        </div>
      </div>

      {/* Keyboard Matrix */}
      <div className="flex flex-col items-center gap-1.5 py-2">
        {KEYBOARD_ROWS.map((row, rIdx) => (
          <div key={rIdx} className="flex gap-1.5">
            {row.map((char) => {
              const stat = weaknesses[char]
              const errorRate = stat ? stat.errorRate : 0
              const total = stat ? stat.totalAttempts : 0
              const errors = stat ? stat.errorCount : 0

              let heatBg = 'bg-surfaceElevated border-subtle text-muted'
              if (total > 0) {
                if (errorRate > 0.15) {
                  heatBg =
                    'bg-rose-500/30 border-rose-500/50 text-rose-200 font-bold shadow-[0_0_8px_rgba(244,63,94,0.2)]'
                } else if (errorRate > 0.05) {
                  heatBg =
                    'bg-amber-500/20 border-amber-500/40 text-amber-200 font-medium'
                } else {
                  heatBg = 'bg-lime/10 border-lime/20 text-lime/90 font-medium'
                }
              }

              return (
                <div
                  key={char}
                  title={`${char.toUpperCase()}: ${errors}/${total} errors (${Math.round(
                    errorRate * 100
                  )}%)`}
                  className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border font-mono text-xs uppercase transition-all hover:scale-105 cursor-default ${heatBg}`}
                >
                  {char}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {/* Weakness Diagnostic Banner */}
      {weakKeys.length > 0 ? (
        <div className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <span className="font-bold">Targeted Drill Focus:</span>
            <span>
              Your highest error rates occurred on{' '}
              {weakKeys.map((w) => (
                <span
                  key={w.char}
                  className="mx-0.5 inline-block rounded bg-amber-400/20 px-1 font-mono font-bold text-white uppercase"
                >
                  {w.char}
                </span>
              ))}
            </span>
          </div>
          <span className="text-[11px] text-amber-300/80">
            Slow down on these keys to stabilize consistency
          </span>
        </div>
      ) : (
        <div className="rounded-lg border border-subtle bg-surfaceElevated px-3 py-2 text-center text-xs text-muted">
          Excellent accuracy profile across all home and upper row keys.
        </div>
      )}
    </div>
  )
}
