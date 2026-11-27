import { useEffect } from 'react'
import type { TypingSessionResult } from '../types/typing.types'
import { KeyboardHeatmap } from './KeyboardHeatmap'

interface TypingResultsProps {
  readonly result: TypingSessionResult
  readonly onRestart: () => void
  readonly onNextPassage: () => void
  readonly onOpenHistory: () => void
}

export function TypingResults({
  result,
  onRestart,
  onNextPassage,
  onOpenHistory,
}: TypingResultsProps) {
  const { metrics, config, passage, raceDetails } = result

  // Tab + Enter shortcut to restart quickly
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        onRestart()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onRestart])

  // Sparkline data calculation
  const snapshots = metrics.wpmSnapshots
  const maxWpm = Math.max(60, ...snapshots.map((s) => s.correctWpm))
  const sparkPoints = snapshots
    .map((s, idx) => {
      const x = (idx / Math.max(1, snapshots.length - 1)) * 300
      const y = 80 - (s.correctWpm / maxWpm) * 70
      return `${x},${y}`
    })
    .join(' ')

  const isRace = config.mode === 'race'
  const playerRank = raceDetails?.position ?? 1

  return (
    <div className="flex flex-col gap-6 rounded-3xl border border-subtle bg-surface/90 p-6 sm:p-8 shadow-2xl backdrop-blur-lg">
      {/* Race Podium / Status Header */}
      <div className="flex flex-col items-center justify-center text-center">
        {isRace ? (
          <div className="flex flex-col items-center">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-2xl border font-display text-2xl font-black shadow-lg ${
                playerRank === 1
                  ? 'border-lime/50 bg-lime/10 text-lime shadow-[0_0_24px_rgba(198,244,50,0.25)]'
                  : playerRank === 2
                  ? 'border-slate-300/40 bg-slate-300/10 text-slate-200'
                  : 'border-amber-600/40 bg-amber-600/10 text-amber-400'
              }`}
            >
              #{playerRank}
            </div>
            <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-white">
              {playerRank === 1 ? 'Victory! 1st Place' : `Finished #${playerRank}`}
            </h2>
            <p className="mt-1 font-body text-xs text-muted">
              Grand Prix Race against{' '}
              {raceDetails?.opponentNames.join(', ') ?? 'opponents'}
            </p>
          </div>
        ) : (
          <div>
            <span className="font-display text-xs font-semibold uppercase tracking-widest text-lime">
              Session Completed
            </span>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
              {passage.title}
            </h2>
            <p className="mt-0.5 font-body text-xs text-muted">
              by {passage.author} &bull; {passage.wordCount} words
            </p>
          </div>
        )}
      </div>

      {/* Main KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Correct WPM */}
        <div className="flex flex-col rounded-2xl border border-subtle bg-surfaceElevated p-4 text-center">
          <span className="font-display text-xs font-semibold uppercase tracking-widest text-muted">
            Net Speed
          </span>
          <div className="mt-2 flex items-baseline justify-center gap-1">
            <span className="font-mono text-4xl font-black text-lime">
              {metrics.correctWpm}
            </span>
            <span className="font-mono text-xs text-muted">WPM</span>
          </div>
          <span className="mt-1 font-mono text-[11px] text-muted">
            Gross: {metrics.grossWpm} WPM
          </span>
        </div>

        {/* Accuracy */}
        <div className="flex flex-col rounded-2xl border border-subtle bg-surfaceElevated p-4 text-center">
          <span className="font-display text-xs font-semibold uppercase tracking-widest text-muted">
            Accuracy
          </span>
          <div className="mt-2 flex items-baseline justify-center gap-1">
            <span className="font-mono text-4xl font-black text-white">
              {metrics.accuracyPercentage}
            </span>
            <span className="font-mono text-xs text-muted">%</span>
          </div>
          <span className="mt-1 font-mono text-[11px] text-muted">
            {metrics.correctCharacters} / {metrics.totalCharactersTyped} chars
          </span>
        </div>

        {/* Consistency */}
        <div className="flex flex-col rounded-2xl border border-subtle bg-surfaceElevated p-4 text-center">
          <span className="font-display text-xs font-semibold uppercase tracking-widest text-muted">
            Consistency
          </span>
          <div className="mt-2 flex items-baseline justify-center gap-1">
            <span className="font-mono text-4xl font-black text-white">
              {metrics.consistencyPercentage}
            </span>
            <span className="font-mono text-xs text-muted">%</span>
          </div>
          <span className="mt-1 font-mono text-[11px] text-muted">
            Rhythm stability index
          </span>
        </div>

        {/* Time Elapsed */}
        <div className="flex flex-col rounded-2xl border border-subtle bg-surfaceElevated p-4 text-center">
          <span className="font-display text-xs font-semibold uppercase tracking-widest text-muted">
            Duration
          </span>
          <div className="mt-2 flex items-baseline justify-center gap-1">
            <span className="font-mono text-4xl font-black text-white">
              {metrics.elapsedSeconds}
            </span>
            <span className="font-mono text-xs text-muted">s</span>
          </div>
          <span className="mt-1 font-mono text-[11px] text-muted">
            Errors: {metrics.incorrectCharacters}
          </span>
        </div>
      </div>

      {/* WPM Sparkline Timeline Chart */}
      {snapshots.length > 2 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-subtle bg-surfaceElevated p-4">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-semibold uppercase tracking-wider text-white">
              Speed Cadence Timeline
            </span>
            <span className="font-mono text-[11px] text-muted">
              Peak: {Math.max(...snapshots.map((s) => s.correctWpm))} WPM
            </span>
          </div>
          <div className="h-24 w-full pt-2">
            <svg
              viewBox="0 0 300 80"
              preserveAspectRatio="none"
              className="h-full w-full overflow-visible"
            >
              {/* Grid lines */}
              <line
                x1="0"
                y1="20"
                x2="300"
                y2="20"
                stroke="rgba(255,255,255,0.05)"
                strokeDasharray="4 4"
              />
              <line
                x1="0"
                y1="50"
                x2="300"
                y2="50"
                stroke="rgba(255,255,255,0.05)"
                strokeDasharray="4 4"
              />

              {/* Sparkline curve */}
              <polyline
                fill="none"
                stroke="#C6F432"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={sparkPoints}
              />
            </svg>
          </div>
        </div>
      )}

      {/* Keyboard Heatmap Analysis */}
      <KeyboardHeatmap weaknesses={metrics.characterWeaknesses} />

      {/* Action Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onOpenHistory}
          className="rounded-xl border border-subtle bg-surfaceElevated px-4 py-2.5 font-display text-xs font-semibold uppercase tracking-wider text-muted transition-colors hover:text-white"
        >
          View Typing History
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onNextPassage}
            className="rounded-xl border border-subtle bg-surfaceElevated px-4 py-2.5 font-display text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-white/30"
          >
            Next Passage
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="rounded-xl bg-lime px-6 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-midnight shadow-lg shadow-lime/10 transition-transform hover:scale-105"
          >
            {isRace ? 'Race Again' : 'Try Again'} (Enter)
          </button>
        </div>
      </div>
    </div>
  )
}
