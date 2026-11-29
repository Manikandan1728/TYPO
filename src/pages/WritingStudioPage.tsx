import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useWritingSession } from '../features/writing/hooks/useWritingSession'
import { SessionSetup } from '../features/writing/components/SessionSetup'
import { EssayEditor } from '../features/writing/components/EssayEditor'
import { SessionTimer } from '../features/writing/components/SessionTimer'
import { WritingMetricsPanel } from '../features/writing/components/WritingMetrics'
import { SessionReport } from '../features/writing/components/SessionReport'
import { WritingHistory } from '../features/writing/components/WritingHistory'
import { ConfirmationModal } from '../features/writing/components/ConfirmationModal'
import { canSubmit } from '../features/writing/engine/sessionEngine'

type StudioView = 'studio' | 'history'

export function WritingStudioPage() {
  const [view, setView] = useState<StudioView>('studio')
  const [resetModalOpen, setResetModalOpen] = useState(false)
  const [submitWarning, setSubmitWarning] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    config,
    updateConfig,
    topic,
    setTopic,
    loadNewTopic,
    content,
    onContentChange,
    handlePaste,
    state,
    fontSize,
    setFontSize,
    focusMode,
    setFocusMode,
    timerSnapshot,
    metrics,
    completedSession,
    lastSaved,
    isSaving,
    hasUnsavedChanges,
    startSession,
    pauseSession,
    resumeSession,
    submitSession,
    resetSession,
  } = useWritingSession()

  // Ensure an initial topic is loaded if none exists
  useEffect(() => {
    if (!topic) {
      loadNewTopic()
    }
  }, [topic, loadNewTopic])

  const handleAttemptSubmit = () => {
    const validation = canSubmit(state, content)
    if (!validation.canSubmit) {
      setSubmitError(validation.error || 'Cannot submit essay.')
      return
    }

    if (validation.warning) {
      setSubmitWarning(validation.warning)
      return
    }

    submitSession()
  }

  const handleConfirmSubmitWarning = () => {
    setSubmitWarning(null)
    submitSession()
  }

  const handleConfirmReset = async () => {
    setResetModalOpen(false)
    await resetSession()
    await loadNewTopic()
  }

  // Active writing session views (running, paused, time_expired, ready)
  const isInActiveSession =
    state === 'running' || state === 'paused' || state === 'time_expired' || state === 'ready'

  return (
    <div className="min-h-[calc(100vh-4rem)] px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="sr-only">Writing Studio</h1>
      {/* ── View 1: History View ──────────────────────────────────────── */}
      {view === 'history' ? (
        <WritingHistory
          onBackToStudio={() => {
            if (state === 'submitted') {
              resetSession().then(() => loadNewTopic())
            }
            setView('studio')
          }}
        />
      ) : state === 'submitted' && completedSession ? (
        /* ── View 2: Submitted Report View ────────────────────────────── */
        <SessionReport
          session={completedSession}
          onStartAnother={async () => {
            await resetSession()
            await loadNewTopic()
            setView('studio')
          }}
          onViewHistory={() => setView('history')}
        />
      ) : !isInActiveSession ? (
        /* ── View 3: Session Setup View ────────────────────────────────── */
        <div className="space-y-6">
          {/* Top navigation tabs */}
          <div className="mx-auto flex max-w-5xl items-center justify-between border-b border-subtle pb-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setView('studio')}
                className="font-display text-sm font-semibold text-lime border-b-2 border-lime pb-1"
              >
                Studio Setup
              </button>
              <button
                type="button"
                onClick={() => setView('history')}
                className="font-display text-sm font-medium text-muted hover:text-white transition-colors pb-1"
              >
                Saved History
              </button>
              <Link
                to="/writing/arena"
                className="flex items-center gap-1.5 font-display text-sm font-medium text-muted hover:text-lime transition-colors pb-1"
              >
                <span>AI Writing Arena</span>
                <span className="rounded bg-lime/20 px-1.5 py-0.2 font-mono text-[9px] font-bold text-lime">NEW</span>
              </Link>
            </div>
            <div className="text-xs font-mono text-muted">
              TYPO &bull; Intelligent Writing
            </div>
          </div>

          <SessionSetup
            config={config}
            topic={topic}
            onUpdateConfig={updateConfig}
            onRegenerateTopic={loadNewTopic}
            onSelectTopic={setTopic}
            onStartWriting={startSession}
          />
        </div>
      ) : (
        /* ── View 4: Active Writing Workspace ──────────────────────────── */
        <div className="mx-auto max-w-6xl space-y-4">
          {/* Top session bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display text-sm font-bold text-white truncate max-w-md">
                {topic?.title}
              </span>
              <span className="hidden rounded bg-surface-elevated px-2 py-0.5 font-mono text-[10px] text-lime font-medium sm:inline-block">
                {config.category}
              </span>
            </div>

            {/* Timer component */}
            <SessionTimer
              remainingSeconds={timerSnapshot.remainingSeconds}
              totalElapsedSeconds={timerSnapshot.totalElapsedSeconds}
              isUntimed={config.durationOption === 'untimed'}
              isExpired={state === 'time_expired' || timerSnapshot.isExpired}
              isPaused={state === 'paused'}
              strictMode={config.strictMode}
              onPause={pauseSession}
              onResume={resumeSession}
            />
          </div>

          {/* Time Expired Notice */}
          {state === 'time_expired' && (
            <div className="rounded-md border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300 animate-pulse flex items-center justify-between">
              <span>
                <strong>Time has expired.</strong> Your work has been preserved. Review and submit your essay to generate your performance report.
              </span>
              <button
                type="button"
                onClick={handleAttemptSubmit}
                className="ml-3 rounded bg-red-500 px-3 py-1 font-display font-semibold text-white hover:bg-red-600"
              >
                Submit Now
              </button>
            </div>
          )}

          {/* Paused Overlay or Notice */}
          {state === 'paused' && (
            <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300 flex items-center justify-between">
              <span>
                Session is paused. Timer and active writing metrics are suspended until you resume.
              </span>
              <button
                type="button"
                onClick={resumeSession}
                className="rounded bg-amber-400 px-3 py-1 font-display font-bold text-midnight hover:bg-amber-300"
              >
                Resume Writing
              </button>
            </div>
          )}

          {/* Main workspace layout */}
          <div className={`grid gap-6 ${focusMode ? 'grid-cols-1' : 'lg:grid-cols-12'}`}>
            {/* Editor Area */}
            <div className={focusMode ? 'col-span-1' : 'lg:col-span-8'}>
              <EssayEditor
                content={content}
                onChange={onContentChange}
                onPaste={handlePaste}
                fontSize={fontSize}
                onChangeFontSize={setFontSize}
                spellcheck={config.spellcheck}
                focusMode={focusMode}
                onToggleFocusMode={() => setFocusMode((f) => !f)}
                isSaving={isSaving}
                lastSaved={lastSaved}
                hasUnsavedChanges={hasUnsavedChanges}
                wordCount={metrics.wordCount}
                characterCount={metrics.characterCount}
                paragraphCount={metrics.paragraphCount}
                onSubmit={handleAttemptSubmit}
                onReset={() => setResetModalOpen(true)}
                disabled={state === 'paused'}
              />
            </div>

            {/* Contextual Metrics Sidebar (Hidden in Focus Mode) */}
            {!focusMode && (
              <div className="space-y-4 lg:col-span-4">
                <WritingMetricsPanel
                  metrics={metrics}
                  wordTarget={config.wordTarget}
                  compact={false}
                  showChart={true}
                />

                {/* Topic quick guidance */}
                {topic?.writingGuidance && topic.writingGuidance.length > 0 && (
                  <div className="rounded-lg border border-subtle bg-surface p-4 text-xs text-muted">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                      Writing Guidance:
                    </span>
                    <ul className="mt-2 list-inside list-disc space-y-1 text-muted/90">
                      {topic.writingGuidance.map((g, idx) => (
                        <li key={idx}>{g}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Warning Modal for Short Essay Submission */}
      <ConfirmationModal
        isOpen={submitWarning !== null}
        title="Submit Brief Essay?"
        description={submitWarning || ''}
        confirmText="Yes, Submit Essay"
        cancelText="Continue Writing"
        variant="warning"
        onConfirm={handleConfirmSubmitWarning}
        onCancel={() => setSubmitWarning(null)}
      />

      {/* Error Modal for Empty Content */}
      <ConfirmationModal
        isOpen={submitError !== null}
        title="Cannot Submit"
        description={submitError || ''}
        confirmText="OK"
        variant="primary"
        onConfirm={() => setSubmitError(null)}
        onCancel={() => setSubmitError(null)}
      />

      {/* Reset Confirmation Modal */}
      <ConfirmationModal
        isOpen={resetModalOpen}
        title="Reset Writing Session"
        description="Are you sure you want to discard your current essay draft and reset the session? All unsaved work will be lost."
        confirmText="Reset Session"
        cancelText="Keep Writing"
        variant="danger"
        onConfirm={handleConfirmReset}
        onCancel={() => setResetModalOpen(false)}
      />
    </div>
  )
}
