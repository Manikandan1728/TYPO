import type { AuthoritativePlayerState } from '../types/race.types'

interface MultiplayerRaceResultsProps {
  players: readonly AuthoritativePlayerState[]
  currentUserId: string
  persistenceState?: {
    status: 'IDLE' | 'SAVING' | 'SAVED' | 'RETRYING' | 'FAILED'
    error?: string
    retryCount?: number
  }
  onReturnToLobby: () => void
}

export function MultiplayerRaceResults({
  players,
  currentUserId,
  persistenceState,
  onReturnToLobby,
}: MultiplayerRaceResultsProps) {
  const sorted = [...players].sort((a, b) => (a.finalRank || 99) - (b.finalRank || 99))
  const myResult = sorted.find((p) => p.id === currentUserId)

  return (
    <div
      data-testid="multiplayer-race-results"
      className="p-6 rounded-2xl border border-subtle bg-surface space-y-6"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-subtle gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="text-xs font-mono text-lime uppercase tracking-wider">Race Completed</div>
            {persistenceState && persistenceState.status !== 'IDLE' && (
              <span
                data-testid="persistence-status-badge"
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                  persistenceState.status === 'SAVED'
                    ? 'border border-lime/40 bg-lime/10 text-lime'
                    : persistenceState.status === 'SAVING'
                    ? 'border border-cyan-400/40 bg-cyan-400/10 text-cyan-300 animate-pulse'
                    : persistenceState.status === 'RETRYING'
                    ? 'border border-amber-400/40 bg-amber-400/10 text-amber-300 animate-pulse'
                    : 'border border-red-500/40 bg-red-500/10 text-red-400'
                }`}
              >
                {persistenceState.status === 'SAVED' && '✓ Saved to Cloud'}
                {persistenceState.status === 'SAVING' && '☁ Saving result...'}
                {persistenceState.status === 'RETRYING' &&
                  `↻ Retrying save (${persistenceState.retryCount || 1}/3)...`}
                {persistenceState.status === 'FAILED' && '✕ Cloud save failed (local only)'}
              </span>
            )}
          </div>
          <h2 className="text-2xl font-display font-extrabold text-white">
            Official Grand Prix Standings
          </h2>
        </div>

        <button
          type="button"
          data-testid="return-to-lobby-btn"
          onClick={onReturnToLobby}
          className="px-5 py-2.5 rounded-xl bg-lime text-midnight font-display font-bold text-sm hover:bg-lime/90 transition-colors shadow-sm"
        >
          Return to Paddock & Rematch →
        </button>
      </div>

      {/* Driver Highlight Card */}
      {myResult && (
        <div className="p-4 rounded-xl border border-lime/40 bg-lime/10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-lime font-bold">Your Performance</div>
            <div className="text-xl font-display font-bold text-white">
              Position: #{myResult.finalRank || myResult.currentRank}
            </div>
          </div>
          <div className="flex items-center gap-6 text-sm font-mono text-white">
            <div>
              <span className="text-muted block text-xs">Correct Speed</span>
              {myResult.correctWpm} WPM
            </div>
            <div>
              <span className="text-muted block text-xs">Accuracy</span>
              {myResult.accuracy}%
            </div>
            <div>
              <span className="text-muted block text-xs">Mistakes</span>
              {myResult.incorrectInputs}
            </div>
          </div>
        </div>
      )}

      {/* Standings Table */}
      <div className="border border-subtle rounded-xl overflow-hidden">
        <table className="w-full text-left text-xs font-mono">
          <thead className="bg-midnight text-muted border-b border-subtle uppercase">
            <tr>
              <th className="p-3">Rank</th>
              <th className="p-3">Driver</th>
              <th className="p-3 text-right">Correct WPM</th>
              <th className="p-3 text-right">Accuracy</th>
              <th className="p-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle/50">
            {sorted.map((p) => {
              const isMe = p.id === currentUserId
              return (
                <tr
                  key={p.id}
                  className={`hover:bg-midnight/30 transition-colors ${
                    isMe ? 'bg-lime/5 font-bold' : ''
                  }`}
                >
                  <td className="p-3 font-display font-bold text-sm">
                    #{p.finalRank || p.currentRank}
                  </td>
                  <td className="p-3">
                    <span className="text-white">{p.displayName}</span> {isMe && '(You)'}
                  </td>
                  <td className="p-3 text-right text-white">{p.correctWpm}</td>
                  <td className="p-3 text-right text-white">{p.accuracy}%</td>
                  <td className="p-3 text-right">
                    {p.isFinished ? (
                      <span className="text-lime">FINISHED</span>
                    ) : p.isDNF ? (
                      <span className="text-red-400">DNF</span>
                    ) : (
                      <span className="text-muted">ACTIVE</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
