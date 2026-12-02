import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useTypingSession } from '../hooks/useTypingSession'
import { ModeSelector } from './ModeSelector'
import { TypingMetricsHeader } from './TypingMetricsHeader'
import { PassageDisplay } from './PassageDisplay'
import { TypingResults } from './TypingResults'
import { TypingHistoryModal } from './TypingHistoryModal'
import { RaceTrackVisualizer } from '../../racing/components/RaceTrackVisualizer'
import { selectPassage } from '../data/passages'

const LazyRaceRenderer3D = lazy(() =>
  import('../../racing/renderer/RaceRenderer3D').then((m) => ({
    default: m.RaceRenderer3D,
  }))
)

export function TypingArena() {
  const {
    status,
    config,
    passage,
    engineState,
    elapsedSeconds,
    raceSnapshot,
    sessionResult,
    handleKey,
    resetSession,
    startCountdown,
  } = useTypingSession()

  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Focus input automatically on mount and status changes without scrolling the page
  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
  }, [status])

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Prevent default scrolling on space
    if (e.key === ' ') {
      e.preventDefault()
    }
    // Prevent Tab from leaving arena during typing
    if (e.key === 'Tab') {
      e.preventDefault()
      return
    }

    handleKey(e.key)
  }

  const focusInput = () => {
    inputRef.current?.focus({ preventScroll: true })
  }

  const isCompleted = status === 'completed' || status === 'time_expired'

  // Calculate consecutive correct keystroke streak for 3D spark effects
  const correctStreak = useMemo(() => {
    let streak = 0
    for (let i = engineState.keystrokes.length - 1; i >= 0; i--) {
      if (engineState.keystrokes[i].isCorrect && !engineState.keystrokes[i].isBackspace) {
        streak++
      } else {
        break
      }
    }
    return streak
  }, [engineState.keystrokes])

  const isTypingError = engineState.strictBlocked || engineState.uncorrectedErrors > 0

  return (
    <div className="relative mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8">
      {/* Hidden Native Input for full accessibility and keyboard capture */}
      <input
        ref={inputRef}
        type="text"
        className="fixed -left-[9999px] top-0 h-0 w-0 opacity-0 pointer-events-none"
        onKeyDown={handleInputKeyDown}
        autoFocus
        tabIndex={0}
        aria-label="Typing Input Buffer"
      />

      {/* Mode Selector Navigation */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-display text-xs font-bold uppercase tracking-widest text-lime">
              Arena
            </span>
            <span className="text-muted">&bull;</span>
            <h1 className="font-display text-xl font-bold tracking-tight text-white">
              Typing Arena
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setIsHistoryOpen(true)}
            className="rounded-xl border border-subtle bg-surface px-3 py-1.5 font-display text-xs font-semibold uppercase tracking-wider text-muted transition-colors hover:text-white"
          >
            History & Records
          </button>
        </div>

        <ModeSelector
          config={config}
          disabled={status === 'running' || status === 'countdown'}
          onChangeConfig={(partial) => {
            const next = { ...config, ...partial }
            resetSession(next)
          }}
        />
      </div>

      {/* Results View or Active Arena */}
      {isCompleted && sessionResult ? (
        <TypingResults
          result={sessionResult}
          onRestart={() => resetSession()}
          onNextPassage={() => {
            const nextPassage = selectPassage()
            resetSession(undefined, nextPassage)
          }}
          onOpenHistory={() => setIsHistoryOpen(true)}
        />
      ) : (
        <div className="flex flex-col gap-6" onClick={focusInput}>
          {/* 3D Immersive WebGL Racing Viewport in Race Mode (Code-split with SVG fallback) */}
          {config.mode === 'race' && raceSnapshot && (
            <Suspense fallback={<RaceTrackVisualizer snapshot={raceSnapshot} />}>
              <LazyRaceRenderer3D
                snapshot={raceSnapshot}
                correctStreak={correctStreak}
                isTypingError={isTypingError}
                onFocusRequested={focusInput}
              />
            </Suspense>
          )}

          {/* Real-time Performance Metrics Header */}
          <TypingMetricsHeader
            engineState={engineState}
            elapsedSeconds={elapsedSeconds}
            status={status}
            config={config}
            totalChars={passage.characterCount}
          />

          {/* Passage Display with Non-shifting Geometry and Caret */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-muted">
              <span className="font-display font-medium text-white/80">
                {passage.title}{' '}
                <span className="text-muted/60">by {passage.author}</span>
              </span>
              <span className="font-mono">
                {engineState.cursorIndex} / {passage.characterCount} chars
              </span>
            </div>

            <PassageDisplay
              engineState={engineState}
              onFocusRequested={focusInput}
              disabled={status === 'countdown'}
            />
          </div>

          {/* Start / Reset Action Bar */}
          <div className="flex items-center justify-between rounded-xl border border-subtle bg-surface/50 p-3">
            <span className="font-body text-xs text-muted">
              {status === 'ready'
                ? config.mode === 'race'
                  ? 'Click "Start Race" or type any key to initiate countdown'
                  : 'Start typing to begin timer'
                : status === 'countdown'
                ? 'Countdown in progress...'
                : 'Keep typing &bull; Correct errors to maintain velocity'}
            </span>

            <div className="flex items-center gap-2">
              {status === 'ready' && config.mode === 'race' && (
                <button
                  type="button"
                  onClick={startCountdown}
                  className="rounded-lg bg-lime px-4 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-midnight hover:scale-105 transition-transform"
                >
                  Start Race
                </button>
              )}
              <button
                type="button"
                onClick={() => resetSession()}
                className="rounded-lg border border-subtle bg-surfaceElevated px-3 py-1.5 font-display text-xs font-semibold uppercase text-muted hover:text-white transition-colors"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      <TypingHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
      />
    </div>
  )
}
