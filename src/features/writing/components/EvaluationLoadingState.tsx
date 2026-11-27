export function EvaluationLoadingState() {
  return (
    <div className="rounded-lg border border-subtle bg-surface p-8 text-center animate-pulse">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-lime/10 text-lime">
        <svg
          className="h-6 w-6 animate-spin"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      </div>
      <h3 className="mt-4 font-display text-lg font-bold text-white">
        Analyzing Essay Composition
      </h3>
      <p className="mt-1 text-xs text-muted max-w-md mx-auto">
        Evaluating topic relevance, lexical diversity, structural coherence, grammatical precision, and argument cohesion...
      </p>

      {/* Progress stage indicators */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] text-muted">
        <span className="rounded bg-surface-elevated px-2.5 py-1 border border-subtle">
          1. Lexical Tokenization
        </span>
        <span>→</span>
        <span className="rounded bg-surface-elevated px-2.5 py-1 border border-subtle">
          2. Coherence Analysis
        </span>
        <span>→</span>
        <span className="rounded bg-surface-elevated px-2.5 py-1 border border-subtle">
          3. Multi-Criterion Scoring
        </span>
      </div>
    </div>
  )
}
