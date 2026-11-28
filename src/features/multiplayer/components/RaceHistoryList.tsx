import { useState, useEffect } from 'react'

export interface MultiplayerRaceHistoryItem {
  race: {
    id: string
    roomId: string | null
    raceType: 'PRIVATE_ROOM' | 'MATCHMADE'
    passageId: string
    passageTitle: string
    passageAuthor: string
    passageLength: string
    passageWordCount: number
    passageText: string
    totalParticipants: number
    finishedCount: number
    durationMs: number
    startedAt: string
    completedAt: string
    persistenceStatus: 'PENDING' | 'SAVING' | 'SAVED' | 'RETRYING' | 'FAILED'
    persistenceError: string | null
    retryCount: number
  }
  participant: {
    id: string
    raceId: string
    userId: string
    username: string
    displayName: string
    avatar: string
    vehicleId: string
    rank: number
    finishTimeMs: number
    grossWpm: number
    correctWpm: number
    netWpm: number
    accuracy: number
    totalInputs: number
    correctInputs: number
    incorrectInputs: number
    corrections: number
    isDNF: boolean
    disqualifiedReason: string | null
    integrityStatus: 'SERVER_VALIDATED' | 'UNVERIFIED_CLIENT' | 'FLAGGED' | 'INVALIDATED'
    cheatFlags: string[]
    createdAt: string
  }
  participantsCount: number
}

export function RaceHistoryList() {
  const [history, setHistory] = useState<MultiplayerRaceHistoryItem[]>([])
  const [selectedRaceId, setSelectedRaceId] = useState<string | null>(null)
  const [raceDetail, setRaceDetail] = useState<{
    race: MultiplayerRaceHistoryItem['race']
    participants: MultiplayerRaceHistoryItem['participant'][]
  } | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [page, setPage] = useState(0)
  const [total, setTotal] = useState(0)
  const pageSize = 5

  useEffect(() => {
    let cancelled = false
    const fetchData = async () => {
      setIsLoading(true)
      try {
        const res = await fetch(`/api/v1/multiplayer/history?limit=${pageSize}&offset=${page * pageSize}`, {
          credentials: 'include',
        })
        if (res.ok && !cancelled) {
          const json = await res.json()
          setHistory(json.data || [])
          setTotal(json.pagination?.total || 0)
        }
      } catch (err) {
        if (!cancelled) console.error('Failed to load multiplayer race history:', err)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }
    fetchData()
    return () => {
      cancelled = true
    }
  }, [page])

  const openDetail = async (raceId: string) => {
    setSelectedRaceId(raceId)
    setDetailLoading(true)
    try {
      const res = await fetch(`/api/v1/multiplayer/history/${raceId}`, {
        credentials: 'include',
      })
      if (res.ok) {
        const json = await res.json()
        setRaceDetail(json.data)
      }
    } catch (err) {
      console.error('Failed to fetch race details:', err)
    } finally {
      setDetailLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Race History Table / List */}
      <div className="overflow-hidden rounded-2xl border border-subtle bg-surface">
        <div className="flex items-center justify-between border-b border-subtle px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-cyan-400" />
            <h3 className="font-display text-sm font-bold text-white">Competitive Multiplayer History</h3>
          </div>
          <span className="font-mono text-xs text-muted">{total} completed races</span>
        </div>

        {isLoading ? (
          <div className="py-8 text-center font-mono text-xs text-muted">Loading verified races...</div>
        ) : history.length === 0 ? (
          <div className="py-10 text-center font-mono text-xs text-muted">
            No competitive multiplayer races recorded yet. Join or host a race in the Multiplayer Arena!
          </div>
        ) : (
          <div className="divide-y divide-subtle">
            {history.map(({ race, participant, participantsCount }) => (
              <div
                key={race.id}
                onClick={() => openDetail(race.id)}
                className="flex cursor-pointer items-center justify-between p-4 transition-colors hover:bg-surfaceElevated"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                        participant.rank === 1
                          ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                          : participant.rank === 2
                          ? 'bg-slate-300/20 text-slate-200 border border-slate-300/40'
                          : participant.rank === 3
                          ? 'bg-amber-700/20 text-amber-500 border border-amber-700/40'
                          : 'bg-white/10 text-muted'
                      }`}
                    >
                      P{participant.rank} / {participantsCount}
                    </span>
                    <span className="font-display text-sm font-semibold text-white">
                      {race.passageTitle}
                    </span>
                    <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-muted capitalize">
                      {race.raceType === 'MATCHMADE' ? 'Matchmade GP' : 'Custom Lobby'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <span>{new Date(race.completedAt).toLocaleDateString()}</span>
                    <span>&bull;</span>
                    <span className="font-mono">Acc: {Math.round(participant.accuracy)}%</span>
                    <span>&bull;</span>
                    <span
                      className={`font-mono text-[10px] ${
                        participant.integrityStatus === 'SERVER_VALIDATED'
                          ? 'text-lime'
                          : 'text-amber-400'
                      }`}
                    >
                      ✓ {participant.integrityStatus.toLowerCase()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="font-mono text-base font-bold text-lime">
                      {Math.round(participant.correctWpm)} <span className="text-xs text-muted">WPM</span>
                    </div>
                    <div className="font-mono text-[10px] text-muted">
                      {(participant.finishTimeMs / 1000).toFixed(1)}s
                    </div>
                  </div>
                  <span className="text-xs text-muted">&rarr;</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination controls */}
        {total > pageSize && (
          <div className="flex items-center justify-between border-t border-subtle px-4 py-3">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="rounded border border-subtle px-3 py-1 font-mono text-xs text-muted hover:text-white disabled:opacity-30"
            >
              Previous
            </button>
            <span className="font-mono text-xs text-muted">
              Page {page + 1} of {Math.ceil(total / pageSize)}
            </span>
            <button
              onClick={() => setPage((p) => ((p + 1) * pageSize < total ? p + 1 : p))}
              disabled={(page + 1) * pageSize >= total}
              className="rounded border border-subtle px-3 py-1 font-mono text-xs text-muted hover:text-white disabled:opacity-30"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Race Detail Modal */}
      {selectedRaceId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-3xl border border-subtle bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-subtle pb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-white">Grand Prix Race Breakdown</h3>
                <p className="font-mono text-xs text-muted">ID: {selectedRaceId}</p>
              </div>
              <button
                onClick={() => {
                  setSelectedRaceId(null)
                  setRaceDetail(null)
                }}
                className="rounded-full p-2 text-muted hover:bg-white/10 hover:text-white"
              >
                ✕
              </button>
            </div>

            {detailLoading || !raceDetail ? (
              <div className="py-12 text-center font-mono text-xs text-muted">Loading telemetry...</div>
            ) : (
              <div className="flex flex-col gap-6">
                {/* Passage info card */}
                <div className="rounded-xl border border-subtle bg-midnight/50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-semibold text-white">{raceDetail.race.passageTitle}</span>
                    <span className="font-mono text-xs text-muted">by {raceDetail.race.passageAuthor}</span>
                  </div>
                  <div className="mt-2 text-xs text-muted italic line-clamp-2">
                    &ldquo;{raceDetail.race.passageText}&rdquo;
                  </div>
                </div>

                {/* Final Standings Table */}
                <div className="overflow-hidden rounded-xl border border-subtle">
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="bg-surfaceElevated text-muted">
                      <tr>
                        <th className="p-3">Rank</th>
                        <th className="p-3">Driver</th>
                        <th className="p-3 text-right">Correct WPM</th>
                        <th className="p-3 text-right">Accuracy</th>
                        <th className="p-3 text-right">Time</th>
                        <th className="p-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-subtle bg-midnight/30">
                      {raceDetail.participants.map((p) => (
                        <tr key={p.id} className="hover:bg-white/5">
                          <td className="p-3 font-bold">
                            <span
                              className={`rounded px-1.5 py-0.5 ${
                                p.rank === 1
                                  ? 'bg-amber-400/20 text-amber-300'
                                  : p.rank === 2
                                  ? 'bg-slate-300/20 text-slate-200'
                                  : p.rank === 3
                                  ? 'bg-amber-700/20 text-amber-500'
                                  : 'text-muted'
                              }`}
                            >
                              P{p.rank}
                            </span>
                          </td>
                          <td className="p-3 font-semibold text-white">{p.displayName}</td>
                          <td className="p-3 text-right font-bold text-lime">{Math.round(p.correctWpm)}</td>
                          <td className="p-3 text-right text-muted">{Math.round(p.accuracy)}%</td>
                          <td className="p-3 text-right text-muted">{(p.finishTimeMs / 1000).toFixed(2)}s</td>
                          <td className="p-3 text-right">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] uppercase ${
                                p.integrityStatus === 'SERVER_VALIDATED'
                                  ? 'bg-lime/10 text-lime'
                                  : 'bg-red-500/10 text-red-400'
                              }`}
                            >
                              {p.integrityStatus === 'SERVER_VALIDATED' ? 'Verified' : 'Flagged'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end">
                  <button
                    onClick={() => {
                      setSelectedRaceId(null)
                      setRaceDetail(null)
                    }}
                    className="rounded-xl border border-subtle bg-surfaceElevated px-4 py-2 font-display text-xs text-white hover:bg-white/10"
                  >
                    Close Breakdown
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
