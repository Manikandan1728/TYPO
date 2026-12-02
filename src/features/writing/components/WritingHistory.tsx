import { useState, useEffect, useMemo } from 'react'
import type { CompletedSession, WritingCategory } from '../types/writing.types'
import { CATEGORY_LABELS, DIFFICULTY_LABELS } from '../types/writing.types'
import { localWritingRepository } from '../services/writingRepository'
import { ConfirmationModal } from './ConfirmationModal'

interface WritingHistoryProps {
  onBackToStudio: () => void
  onOpenReport?: (session: CompletedSession) => void
}

export function WritingHistory({ onBackToStudio }: WritingHistoryProps) {
  const [sessions, setSessions] = useState<CompletedSession[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<WritingCategory | 'all'>('all')
  const [selectedSession, setSelectedSession] = useState<CompletedSession | null>(null)
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null)
  const [isClearingAll, setIsClearingAll] = useState(false)
  const [copied, setCopied] = useState(false)

  const loadHistory = async () => {
    setIsLoading(true)
    const list = await localWritingRepository.getCompletedSessions()
    setSessions(list)
    setIsLoading(false)
  }

  useEffect(() => {
    let active = true
    localWritingRepository.getCompletedSessions().then((list) => {
      if (active) {
        setSessions(list)
        setIsLoading(false)
      }
    })
    return () => {
      active = false
    }
  }, [])

  const filteredSessions = useMemo(() => {
    let result = [...sessions]

    if (categoryFilter !== 'all') {
      result = result.filter((s) => s.topic.category === categoryFilter)
    }

    if (searchQuery.trim().length > 0) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(
        (s) =>
          s.topic.title.toLowerCase().includes(q) ||
          s.content.toLowerCase().includes(q) ||
          s.topic.description.toLowerCase().includes(q),
      )
    }

    return result
  }, [sessions, categoryFilter, searchQuery])

  const handleDeleteSession = async () => {
    if (sessionToDelete) {
      await localWritingRepository.deleteCompletedSession(sessionToDelete)
      if (selectedSession?.id === sessionToDelete) {
        setSelectedSession(null)
      }
      setSessionToDelete(null)
      await loadHistory()
    }
  }

  const handleClearAll = async () => {
    await localWritingRepository.clearAllHistory()
    setSelectedSession(null)
    setIsClearingAll(false)
    await loadHistory()
  }

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Ignore
    }
  }

  const handleDownload = (session: CompletedSession) => {
    const header = `Topic: ${session.topic.title}\nCategory: ${CATEGORY_LABELS[session.topic.category]}\nDate: ${new Date(session.submittedAt).toLocaleString()}\n\n${'='.repeat(60)}\n\n`
    const blob = new Blob([header + session.content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `essay-${session.id}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-subtle pb-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-widest text-lime">
            Archive & Portfolio
          </span>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Writing Session History
          </h1>
          <p className="mt-1 text-xs text-muted">
            Locally preserved essays and typing performance reports stored in this browser.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {sessions.length > 0 && (
            <button
              type="button"
              onClick={() => setIsClearingAll(true)}
              className="rounded border border-subtle px-3 py-1.5 text-xs text-muted transition-colors hover:border-red-400/40 hover:text-red-400"
            >
              Clear All History
            </button>
          )}
          <button
            type="button"
            onClick={onBackToStudio}
            className="rounded-md bg-lime px-4 py-1.5 font-display text-xs font-bold text-midnight transition-all hover:brightness-110"
          >
            &larr; Back to Studio
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      {sessions.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search past essays by title or content..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="min-w-[240px] flex-1 rounded border border-subtle bg-surface px-3 py-2 text-xs text-white placeholder-muted focus:border-lime focus:outline-none"
          />

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as WritingCategory | 'all')}
            className="rounded border border-subtle bg-surface px-3 py-2 text-xs text-white focus:border-lime focus:outline-none"
          >
            <option value="all">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([catKey, label]) => (
              <option key={catKey} value={catKey}>
                {label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Content Area */}
      {isLoading ? (
        <div className="py-16 text-center text-sm text-muted">
          Loading your writing sessions...
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-lg border border-subtle bg-surface p-12 text-center">
          <h3 className="font-display text-lg font-bold text-white">
            No completed writing sessions yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-muted">
            Once you submit an essay in the Writing Studio, it will be safely saved here with full performance analytics.
          </p>
          <button
            type="button"
            onClick={onBackToStudio}
            className="mt-6 rounded-md bg-lime px-5 py-2.5 font-display text-xs font-bold text-midnight hover:brightness-110"
          >
            Start Your First Essay &rarr;
          </button>
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="py-12 text-center text-sm text-muted">
          No saved essays match your filter criteria.
        </div>
      ) : (
        <div className="grid gap-3">
          {filteredSessions.map((s) => (
            <div
              key={s.id}
              className="flex flex-col justify-between gap-4 rounded-lg border border-subtle bg-surface p-5 transition-all hover:border-white/20 sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-surface-elevated px-2 py-0.5 font-mono text-[10px] text-lime font-medium">
                    {CATEGORY_LABELS[s.topic.category]}
                  </span>
                  <span className="rounded border border-subtle px-1.5 py-0.5 font-mono text-[10px] text-muted capitalize">
                    {DIFFICULTY_LABELS[s.topic.difficulty]}
                  </span>
                  <span className="text-[11px] font-mono text-muted">
                    {new Date(s.submittedAt).toLocaleDateString()}
                  </span>
                  {s.evaluation && (
                    <span className="rounded bg-lime/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-lime border border-lime/30">
                      Score: {s.evaluation.overallScoreOutOfTen != null ? `${s.evaluation.overallScoreOutOfTen.toFixed(1)}/10` : 'Unscored'}
                      {s.evaluation.overallBandScore ? ` (${s.evaluation.overallBandScore})` : ''}
                    </span>
                  )}
                </div>
                <h3 className="font-display text-base font-bold text-white">
                  {s.topic.title}
                </h3>
                <div className="flex items-center gap-4 text-xs font-mono text-muted">
                  <span>
                    <strong className="text-white">{s.metrics.wordCount}</strong> words
                  </span>
                  <span>
                    <strong className="text-white">{s.metrics.compositionWpm}</strong> WPM
                  </span>
                  <span>
                    <strong className="text-white">
                      {Math.floor(s.metrics.totalElapsedSeconds / 60)}m
                    </strong>{' '}
                    duration
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedSession(s)}
                  className="rounded border border-subtle bg-surface-elevated/60 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:border-lime hover:text-lime"
                >
                  Read Essay
                </button>
                <button
                  type="button"
                  onClick={() => setSessionToDelete(s.id)}
                  className="rounded border border-subtle px-2.5 py-1.5 text-xs text-muted transition-colors hover:border-red-400/40 hover:text-red-400"
                  title="Delete from history"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View Essay Detail Modal */}
      {selectedSession && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-md animate-fade-in"
        >
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-xl border border-subtle bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-subtle px-6 py-4">
              <div>
                <span className="font-mono text-[10px] text-lime uppercase tracking-wider">
                  {CATEGORY_LABELS[selectedSession.topic.category]}
                </span>
                <h3 className="font-display text-lg font-bold text-white">
                  {selectedSession.topic.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                className="rounded p-1 text-muted hover:text-white"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Essay Text */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              <div className="whitespace-pre-wrap font-body text-sm leading-relaxed text-white/90">
                {selectedSession.content}
              </div>

              {selectedSession.evaluation && (
                <div className="border-t border-subtle pt-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs uppercase tracking-wider text-lime">
                      Saved AI Evaluation ({selectedSession.evaluation.providerLabel})
                    </span>
                    <span className="font-mono text-sm font-bold text-lime">
                      Overall: {selectedSession.evaluation.overallScoreOutOfTen != null ? `${selectedSession.evaluation.overallScoreOutOfTen.toFixed(1)}/10` : 'Unscored'}
                      {selectedSession.evaluation.overallBandScore ? ` • ${selectedSession.evaluation.overallBandScore}` : ''}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-white/80 leading-relaxed bg-surface-elevated/40 p-3 rounded border border-subtle">
                    {selectedSession.evaluation.overallSummary}
                  </p>
                  {selectedSession.evaluation.lexicalMetrics && (
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono text-[11px]">
                      <div className="bg-surface-elevated p-2 rounded border border-subtle">
                        <span className="text-muted block">Lexical TTR</span>
                        <span className="text-white font-bold">{(selectedSession.evaluation.lexicalMetrics.typeTokenRatio * 100).toFixed(0)}%</span>
                      </div>
                      <div className="bg-surface-elevated p-2 rounded border border-subtle">
                        <span className="text-muted block">Avg Sentence</span>
                        <span className="text-white font-bold">{selectedSession.evaluation.lexicalMetrics.averageSentenceLength} words</span>
                      </div>
                      <div className="bg-surface-elevated p-2 rounded border border-subtle">
                        <span className="text-muted block">Readability</span>
                        <span className="text-white font-bold">{selectedSession.evaluation.lexicalMetrics.readabilityScore}/100</span>
                      </div>
                      <div className="bg-surface-elevated p-2 rounded border border-subtle">
                        <span className="text-muted block">Transitions</span>
                        <span className="text-white font-bold">{selectedSession.evaluation.lexicalMetrics.transitionWordCount}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-subtle px-6 py-4 text-xs font-mono text-muted">
              <span>
                {selectedSession.metrics.wordCount} words &bull; {selectedSession.metrics.compositionWpm} WPM
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(selectedSession.content)}
                  className="rounded border border-subtle px-3 py-1.5 text-xs text-white hover:border-white"
                >
                  {copied ? 'Copied!' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload(selectedSession)}
                  className="rounded border border-subtle px-3 py-1.5 text-xs text-white hover:border-white"
                >
                  Download .txt
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Single Session Confirmation Modal */}
      <ConfirmationModal
        isOpen={sessionToDelete !== null}
        title="Delete Session"
        description="Are you sure you want to delete this completed essay from your local history? This action cannot be undone."
        confirmText="Delete Session"
        variant="danger"
        onConfirm={handleDeleteSession}
        onCancel={() => setSessionToDelete(null)}
      />

      {/* Clear All Confirmation Modal */}
      <ConfirmationModal
        isOpen={isClearingAll}
        title="Clear Entire Writing History"
        description="Are you sure you want to permanently erase all completed essays and performance reports from your browser's local storage?"
        confirmText="Clear Everything"
        variant="danger"
        onConfirm={handleClearAll}
        onCancel={() => setIsClearingAll(false)}
      />
    </div>
  )
}
