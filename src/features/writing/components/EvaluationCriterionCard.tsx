import { useState } from 'react'
import type { EvaluationCriterionFeedback, ScoreTier } from '../types/aiEvaluation.types'

interface EvaluationCriterionCardProps {
  criterion: EvaluationCriterionFeedback
  defaultExpanded?: boolean
}

const TIER_BADGES: Record<ScoreTier, { label: string; className: string }> = {
  exemplary: {
    label: 'Exemplary',
    className: 'bg-lime/10 text-lime border-lime/30',
  },
  proficient: {
    label: 'Proficient',
    className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  },
  developing: {
    label: 'Developing',
    className: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  },
  needs_work: {
    label: 'Needs Work',
    className: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
  },
}

export function EvaluationCriterionCard({
  criterion,
  defaultExpanded = false,
}: EvaluationCriterionCardProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded)
  const tierConfig = TIER_BADGES[criterion.tier] || TIER_BADGES.developing

  return (
    <div className="rounded-lg border border-subtle bg-surface transition-colors hover:border-subtle/80">
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        className="flex w-full items-center justify-between p-4 text-left focus:outline-none focus:ring-1 focus:ring-lime"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md border border-subtle bg-surface-elevated font-mono text-sm font-bold text-white">
            {criterion.scoreOutOfTen.toFixed(1)}
          </div>
          <div>
            <h4 className="font-display text-sm font-bold text-white">{criterion.title}</h4>
            <span
              className={`mt-1 inline-block rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${tierConfig.className}`}
            >
              {tierConfig.label}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted">
            {isExpanded ? 'Hide details' : 'View details'}
          </span>
          <svg
            className={`h-4 w-4 text-muted transition-transform duration-200 ${
              isExpanded ? 'rotate-180' : ''
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {isExpanded && (
        <div className="border-t border-subtle p-4 pt-3 space-y-4 animate-fade-in text-xs">
          <p className="leading-relaxed text-muted">{criterion.explanation}</p>

          {/* Strengths */}
          {criterion.strengths.length > 0 && (
            <div>
              <h5 className="font-mono text-[11px] uppercase tracking-wider text-lime">
                Strengths Detected
              </h5>
              <ul className="mt-1.5 space-y-1">
                {criterion.strengths.map((str, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-white/90">
                    <span className="text-lime">✓</span>
                    <span>{str}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Actionable Improvements */}
          {criterion.actionableImprovements.length > 0 && (
            <div>
              <h5 className="font-mono text-[11px] uppercase tracking-wider text-amber-400">
                Actionable Recommendations
              </h5>
              <ul className="mt-1.5 space-y-1">
                {criterion.actionableImprovements.map((imp, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-white/90">
                    <span className="text-amber-400">→</span>
                    <span>{imp}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Detected Examples */}
          {criterion.examplesFound && criterion.examplesFound.length > 0 && (
            <div>
              <h5 className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Observed In Text
              </h5>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {criterion.examplesFound.map((ex, idx) => (
                  <span
                    key={idx}
                    className="rounded bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-white/80 border border-subtle"
                  >
                    "{ex}"
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
