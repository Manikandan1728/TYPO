import type { AuthoritativePlayerState } from '../types/race.types'

interface MultiplayerRaceTrackProps {
  players: readonly AuthoritativePlayerState[]
  currentUserId: string
}

const VEHICLE_COLORS: Record<string, string> = {
  'apex-gt': '#84cc16',
  'phantom-r': '#06b6d4',
  'vortex-turbo': '#f59e0b',
  'spectre-s': '#ec4899',
  'cyber-sport': '#8b5cf6',
  'midnight-racer': '#10b981',
}

export function MultiplayerRaceTrack({ players, currentUserId }: MultiplayerRaceTrackProps) {
  return (
    <div
      data-testid="multiplayer-race-track"
      className="p-5 rounded-2xl border border-subtle bg-surface space-y-4"
    >
      <div className="flex items-center justify-between text-xs font-mono text-muted">
        <span>Circuit Track Progression</span>
        <span>Finish Line 🏁</span>
      </div>

      <div className="space-y-3">
        {players.map((p, idx) => {
          const isMe = p.id === currentUserId
          const color = VEHICLE_COLORS[p.vehicleId] || '#84cc16'
          const pct = Math.min(100, Math.max(0, p.progressNormalized * 100))

          return (
            <div key={p.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-white flex items-center gap-1.5">
                  <span className="text-muted">Lane {idx + 1}:</span>
                  <span className={isMe ? 'text-lime font-bold' : ''}>
                    {p.displayName} {isMe && '(You)'}
                  </span>
                </span>
                <span className="text-muted">
                  {p.correctWpm} WPM • {Math.round(pct)}%
                </span>
              </div>

              {/* Lane track */}
              <div className="relative h-6 rounded-lg bg-midnight border border-subtle/80 overflow-hidden">
                {/* Progress bar */}
                <div
                  className="h-full transition-all duration-100 ease-out rounded-lg opacity-30"
                  style={{ width: `${pct}%`, backgroundColor: color }}
                />

                {/* Vehicle icon representation */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-100 ease-out flex items-center gap-1"
                  style={{ left: `${Math.max(4, Math.min(96, pct))}%` }}
                >
                  <div
                    className="w-4 h-4 rounded-full border border-white/50 flex items-center justify-center text-[9px] font-bold text-midnight shadow-md"
                    style={{ backgroundColor: color }}
                  >
                    🏎️
                  </div>
                </div>

                {/* Strict error braking indicator */}
                {p.isStrictBlocked && (
                  <div className="absolute right-2 top-1 text-[10px] font-mono font-bold text-red-400">
                    BRAKING (ERROR)
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
