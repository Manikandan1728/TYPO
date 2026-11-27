interface ReadyControlProps {
  isReady: boolean
  isAllReady: boolean
  memberCount: number
  onToggleReady: (nextReady: boolean) => Promise<void>
  disabled?: boolean
}

export function ReadyControl({
  isReady,
  isAllReady,
  memberCount: _memberCount,
  onToggleReady,
  disabled = false,
}: ReadyControlProps) {
  return (
    <div className="p-4 rounded-xl border border-subtle bg-surface flex flex-col sm:flex-row items-center justify-between gap-4">
      <div>
        <div className="text-xs font-mono uppercase tracking-wider text-muted">Driver Readiness</div>
        <div className="text-sm text-white font-medium mt-0.5">
          {isAllReady ? (
            <span className="text-lime font-bold">
              🏁 All drivers ready! Ready for race dispatch (Phase 6.3)
            </span>
          ) : (
            <span>
              {isReady
                ? 'You are ready. Waiting for other drivers...'
                : 'Confirm vehicle and settings, then toggle ready.'}
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        data-testid="ready-toggle-btn"
        disabled={disabled}
        onClick={() => onToggleReady(!isReady)}
        className={`w-full sm:w-auto px-6 py-3 rounded-xl font-display font-bold text-sm tracking-wide transition-all shadow-lg ${
          isReady
            ? 'bg-midnight border border-lime text-lime hover:bg-lime/10'
            : 'bg-lime text-midnight hover:bg-lime/90 shadow-lime/10'
        } disabled:opacity-50`}
      >
        {isReady ? 'CANCEL READY' : 'READY UP ⚡'}
      </button>
    </div>
  )
}
