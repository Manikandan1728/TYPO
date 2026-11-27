import type { AuthoritativePlayerState } from '../types/race.types'

interface LiveRaceStandingsProps {
  players: readonly AuthoritativePlayerState[]
  currentUserId: string
}

export function LiveRaceStandings({ players, currentUserId }: LiveRaceStandingsProps) {
  // Sort players by live rank
  const sorted = [...players].sort((a, b) => a.currentRank - b.currentRank)

  return (
    <div
      data-testid="live-standings-card"
      className="p-4 rounded-xl border border-subtle bg-surface space-y-3"
    >
      <div className="flex items-center justify-between pb-2 border-b border-subtle">
        <span className="text-xs font-mono uppercase tracking-wider text-muted">
          Live Standings
        </span>
        <span className="text-xs font-mono text-lime font-bold">
          {players.filter((p) => p.isFinished).length}/{players.length} Finished
        </span>
      </div>

      <div className="space-y-2">
        {sorted.map((p) => {
          const isMe = p.id === currentUserId
          return (
            <div
              key={p.id}
              data-testid={`standing-row-${p.id}`}
              className={`p-2 rounded-lg border text-xs font-mono flex items-center justify-between ${
                isMe
                  ? 'border-lime/50 bg-lime/10 font-bold'
                  : 'border-subtle bg-midnight/50'
              } ${!p.isConnected ? 'opacity-50' : ''}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-5 text-center text-muted">#{p.currentRank}</span>
                <span className="text-white truncate">
                  {p.displayName} {isMe && '(You)'}
                </span>
                {!p.isConnected && (
                  <span className="text-[10px] text-amber-400 border border-amber-400/40 px-1 rounded">
                    Reconnecting
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 text-right flex-shrink-0">
                <div className="text-muted">
                  {p.correctWpm} <span className="text-[10px]">WPM</span>
                </div>
                <div className="w-16 text-right">
                  {p.isFinished ? (
                    <span className="text-lime font-bold">FINISHED</span>
                  ) : (
                    <span>{Math.round(p.progressNormalized * 100)}%</span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
