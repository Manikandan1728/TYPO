interface EvaluationErrorStateProps {
  errorMessage: string
  onRetry: () => void
}

export function EvaluationErrorState({ errorMessage, onRetry }: EvaluationErrorStateProps) {
  return (
    <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-6 text-left">
      <div className="flex items-start gap-4">
        <div className="rounded-md bg-rose-500/10 p-2 text-rose-400">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <div className="flex-1">
          <h4 className="font-display text-base font-bold text-white">Evaluation Interrupted</h4>
          <p className="mt-1 text-xs text-rose-300/80 leading-relaxed">
            {errorMessage || 'Unable to complete essay evaluation. Your completed essay text and typing analytics remain safe.'}
          </p>
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="rounded bg-lime px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-midnight transition-colors hover:bg-lime/90"
            >
              Retry Evaluation
            </button>
            <span className="text-xs text-muted">
              Evaluation failures never affect saved essays or submission history.
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
