import { useState } from 'react'
import { typingRepository } from '../services/typingRepository'
import type { TypingSessionResult } from '../types/typing.types'

interface TypingHistoryModalProps {
  readonly isOpen: boolean
  readonly onClose: () => void
}

export function TypingHistoryModal({ isOpen, onClose }: TypingHistoryModalProps) {
  const [sessions, setSessions] = useState<TypingSessionResult[]>(() =>
    typingRepository.getSessions()
  )
  const personalBests = typingRepository.getPersonalBests()

  if (!isOpen) return null

  const handleClear = () => {
    typingRepository.clearAll()
    setSessions([])
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/80 p-4 backdrop-blur-md"
    >
      <div className="relative flex max-h-[85vh] w-full max-w-2xl flex-col rounded-3xl border border-subtle bg-surface p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-subtle pb-4">
          <div>
            <h3 id="history-dialog-title" className="font-display text-lg font-bold text-white">
              Typing & Race History
            </h3>
            <p className="font-body text-xs text-muted">
              Lifetime records, personal bests, and completed passages
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-white/5 hover:text-white"
          >
            &times;
          </button>
        </div>

        {/* Personal Bests Bar */}
        <div className="mt-4 flex flex-wrap gap-2">
          {Object.entries(personalBests).map(([key, pb]) => (
            <div
              key={key}
              className="flex items-center gap-2 rounded-xl border border-lime/30 bg-lime/10 px-3 py-1.5 font-mono text-xs"
            >
              <span className="font-display font-semibold uppercase text-lime">
                {pb.mode} ({pb.durationOrWords}):
              </span>
              <span className="font-bold text-white">{pb.wpm} WPM</span>
              <span className="text-[10px] text-muted">{pb.accuracy}% acc</span>
            </div>
          ))}
          {Object.keys(personalBests).length === 0 && (
            <span className="font-body text-xs text-muted">
              Complete your first session to establish personal bests.
            </span>
          )}
        </div>

        {/* Sessions List */}
        <div className="mt-4 flex-1 overflow-y-auto space-y-2 pr-1">
          {sessions.length === 0 ? (
            <div className="py-12 text-center font-body text-sm text-muted">
              No typing records yet. Start typing or launch a race to build your log!
            </div>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-subtle bg-surfaceElevated p-3 transition-colors hover:border-white/20"
              >
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-white/5 px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-lime">
                      {s.config.mode}
                    </span>
                    <span className="font-display text-sm font-semibold text-white truncate max-w-[200px]">
                      {s.passage.title}
                    </span>
                  </div>
                  <span className="mt-0.5 font-mono text-[10px] text-muted">
                    {new Date(s.date).toLocaleDateString()} &bull; {s.passage.wordCount} words
                  </span>
                </div>

                <div className="flex items-center gap-4 text-right">
                  <div>
                    <div className="font-mono text-base font-bold text-lime">
                      {s.metrics.correctWpm} <span className="text-xs text-muted">WPM</span>
                    </div>
                    <div className="font-mono text-[10px] text-muted">
                      {s.metrics.accuracyPercentage}% acc &bull; {s.metrics.consistencyPercentage}% rhythm
                    </div>
                  </div>

                  {s.raceDetails && (
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                        s.raceDetails.position === 1
                          ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                          : 'bg-white/10 text-muted'
                      }`}
                    >
                      #{s.raceDetails.position}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 flex items-center justify-between border-t border-subtle pt-3">
          {sessions.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="text-xs text-rose-400 hover:text-rose-300"
            >
              Clear History
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="ml-auto rounded-xl bg-surfaceElevated px-4 py-2 font-display text-xs font-semibold uppercase text-white hover:bg-white/10"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
