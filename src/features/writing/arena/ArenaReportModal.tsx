import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { ArenaTopic, ArenaConfig, ArenaMetrics, ArenaEvaluationResult } from './types'
import { ArenaRadarChart } from './ArenaRadarChart'

interface ArenaReportModalProps {
  topic: ArenaTopic
  config: ArenaConfig
  metrics: ArenaMetrics
  evaluation: ArenaEvaluationResult
  onRestart: () => void
  onRetryEvaluation?: () => void
}

export function ArenaReportModal({
  topic,
  config,
  metrics,
  evaluation,
  onRestart,
  onRetryEvaluation,
}: ArenaReportModalProps) {
  const isEvaluable =
    evaluation.isEvaluable !== false &&
    evaluation.overallScoreOutOfTen !== null &&
    evaluation.evaluationStatus !== 'non_evaluable' &&
    evaluation.evaluationStatus !== 'insufficient_content' &&
    evaluation.evaluationStatus !== 'evaluation_failed'

  const [activeTab, setActiveTab] = useState<'rubric' | 'telemetry' | 'corrections' | 'practice'>(
    isEvaluable ? 'rubric' : 'telemetry',
  )

  const score = isEvaluable && evaluation.overallScoreOutOfTen !== null
    ? Math.round(evaluation.overallScoreOutOfTen * 10)
    : null

  // Task 6: Only calculate official exam band estimates for specific exam categories
  const isExamCategory = topic.category === 'ielts' || topic.category === 'toefl' || topic.category === 'gre'
  let examBandLabel: string | null = null
  let examBandScore: string | null = null

  if (isEvaluable && evaluation.overallScoreOutOfTen !== null && isExamCategory) {
    if (topic.category === 'ielts') {
      examBandLabel = 'Est. IELTS Band'
      // IELTS scale is 0 to 9 in 0.5 increments
      const rawIelts = (evaluation.overallScoreOutOfTen / 10) * 9
      const roundedIelts = Math.round(rawIelts * 2) / 2
      examBandScore = roundedIelts.toFixed(1)
    } else if (topic.category === 'toefl') {
      examBandLabel = 'Est. TOEFL Score'
      // TOEFL independent writing scale is 0 to 30
      const toeflScore = Math.round((evaluation.overallScoreOutOfTen / 10) * 30)
      examBandScore = `${toeflScore}/30`
    } else if (topic.category === 'gre') {
      examBandLabel = 'Est. GRE Score'
      // GRE analytical writing scale is 0 to 6 in 0.5 increments
      const rawGre = (evaluation.overallScoreOutOfTen / 10) * 6
      const roundedGre = Math.round(rawGre * 2) / 2
      examBandScore = roundedGre.toFixed(1)
    }
  }

  // Derive proficiency tier strictly from score
  const derivedTier = score !== null
    ? score >= 85
      ? 'exemplary'
      : score >= 70
        ? 'proficient'
        : score >= 50
          ? 'developing'
          : 'needs_work'
    : null

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'exemplary':
        return 'text-lime border-lime/30 bg-lime/10'
      case 'proficient':
        return 'text-sky-400 border-sky-500/30 bg-sky-500/10'
      case 'developing':
        return 'text-amber-400 border-amber-500/30 bg-amber-500/10'
      default:
        return 'text-rose-400 border-rose-500/30 bg-rose-500/10'
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 sm:p-8">
      {/* Editorial Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 rounded-3xl border border-subtle bg-surface p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${isEvaluable ? 'bg-lime' : 'bg-amber-400'}`} />
            <span className={`font-mono text-xs uppercase tracking-widest ${isEvaluable ? 'text-lime' : 'text-amber-400'}`}>
              {isEvaluable ? 'Evaluation Report' : 'Writing Practice Telemetry'}
            </span>
            <span className="font-mono text-xs text-muted">· {topic.category}</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {topic.title}
          </h1>
          <p className="font-body text-xs text-muted leading-relaxed line-clamp-2 max-w-2xl">
            {evaluation.evaluabilityReason || evaluation.overallSummary}
          </p>
        </div>

        {/* Overall Score / Status Badge */}
        <div className="flex items-center gap-6 rounded-2xl border border-subtle bg-surfaceElevated p-4 sm:p-5 shrink-0">
          {isEvaluable && score !== null ? (
            <>
              <div className="flex flex-col items-center">
                <span className="font-mono text-[10px] uppercase text-muted">AI Score</span>
                <div className="flex items-baseline gap-1">
                  <span className="font-display text-4xl font-extrabold text-lime">{score}</span>
                  <span className="font-mono text-xs text-muted">/100</span>
                </div>
              </div>
              <div className="h-10 w-px bg-subtle" />
              {isExamCategory && examBandLabel && examBandScore ? (
                <div className="flex flex-col items-center">
                  <span className="font-mono text-[10px] uppercase text-muted">{examBandLabel}</span>
                  <span className="font-display text-2xl font-bold text-white">{examBandScore}</span>
                </div>
              ) : derivedTier ? (
                <div className="flex flex-col items-center">
                  <span className="font-mono text-[10px] uppercase text-muted">Proficiency</span>
                  <span className={`font-display text-sm font-bold uppercase tracking-wider ${
                    derivedTier === 'exemplary' ? 'text-lime' : derivedTier === 'proficient' ? 'text-sky-400' : derivedTier === 'developing' ? 'text-amber-400' : 'text-rose-400'
                  }`}>
                    {derivedTier.replace('_', ' ')}
                  </span>
                </div>
              ) : null}
            </>
          ) : (
            <div className="flex flex-col items-center px-2">
              <span className="font-mono text-[10px] uppercase text-amber-400">Content Status</span>
              <span className="font-display text-base font-bold text-white mt-1">
                {evaluation.evaluationStatus === 'insufficient_content'
                  ? 'Insufficient Content'
                  : evaluation.evaluationStatus === 'evaluation_failed'
                    ? 'Evaluation Paused'
                    : 'Not Evaluable'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-subtle font-display text-xs font-bold uppercase tracking-wider">
        {isEvaluable && (
          <button
            type="button"
            onClick={() => setActiveTab('rubric')}
            className={`border-b-2 px-5 py-3 transition-colors ${
              activeTab === 'rubric' ? 'border-lime text-lime' : 'border-transparent text-muted hover:text-white'
            }`}
          >
            8-Dimension Rubric
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab('telemetry')}
          className={`border-b-2 px-5 py-3 transition-colors ${
            activeTab === 'telemetry' ? 'border-lime text-lime' : 'border-transparent text-muted hover:text-white'
          }`}
        >
          Speed & Composition Cadence
        </button>
        {isEvaluable && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('corrections')}
              className={`border-b-2 px-5 py-3 transition-colors ${
                activeTab === 'corrections' ? 'border-lime text-lime' : 'border-transparent text-muted hover:text-white'
              }`}
            >
              Diagnostic Corrections ({evaluation.corrections.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('practice')}
              className={`border-b-2 px-5 py-3 transition-colors ${
                activeTab === 'practice' ? 'border-lime text-lime' : 'border-transparent text-muted hover:text-white'
              }`}
            >
              Targeted Drills
            </button>
          </>
        )}
      </div>

      {/* Tab 1: 8-Dimension Rubric & Radar Chart */}
      {activeTab === 'rubric' && isEvaluable && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Radar Chart Visualizer */}
          <div className="flex flex-col items-center justify-center rounded-3xl border border-subtle bg-surface p-6 shadow-xl lg:col-span-5">
            <span className="mb-2 font-mono text-xs uppercase tracking-wider text-muted">Holistic Dimensions</span>
            <ArenaRadarChart criteria={evaluation.criteria} size={300} />
            <span className="mt-4 text-center font-mono text-[10px] text-muted/70">
              Evaluated against 8 weighted criteria using {evaluation.providerLabel || 'Google Gemini'}
            </span>
          </div>

          {/* Criteria Breakdown List */}
          <div className="flex flex-col gap-3 lg:col-span-7">
            {evaluation.criteria.map((c) => (
              <div
                key={c.criterion}
                className="flex flex-col gap-2 rounded-2xl border border-subtle bg-surface p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-bold text-white">{c.title}</span>
                    <span className="rounded-md border border-subtle bg-surfaceElevated px-1.5 py-0.5 font-mono text-[9px] text-muted">
                      {c.weightPercentage}% wt
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono">
                    <span className={`rounded-md border px-2 py-0.5 text-[10px] uppercase font-bold ${getTierColor(c.tier)}`}>
                      {c.tier}
                    </span>
                    <span className="text-sm font-bold text-white">{c.scorePercentage}%</span>
                  </div>
                </div>

                <p className="font-body text-xs text-muted leading-relaxed">{c.explanation}</p>

                {c.strengths && c.strengths.length > 0 && (
                  <div className="flex flex-wrap gap-1 text-[11px] text-zinc-300">
                    <strong className="text-lime">Strengths:</strong> {c.strengths.join(' · ')}
                  </div>
                )}
                {c.actionableImprovements && c.actionableImprovements.length > 0 && (
                  <div className="flex flex-wrap gap-1 text-[11px] text-zinc-400">
                    <strong className="text-amber-400">Growth:</strong> {c.actionableImprovements.join(' · ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Non-Evaluable Notice Banner (Shown when not evaluable) */}
      {!isEvaluable && (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-subtle bg-surface p-8 sm:p-12 text-center shadow-xl">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/20 text-amber-400 mb-4">
            <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="font-display text-xl font-bold text-white mb-2">
            {evaluation.evaluationStatus === 'insufficient_content'
              ? 'Insufficient Content to Evaluate'
              : evaluation.evaluationStatus === 'evaluation_failed'
                ? 'Evaluation Service Temporarily Unavailable'
                : 'Content Not Evaluable'}
          </h2>
          <p className="max-w-xl font-body text-xs sm:text-sm text-muted leading-relaxed mb-6">
            {evaluation.evaluabilityReason || evaluation.overallSummary}
          </p>
          <div className="flex items-center gap-3">
            {evaluation.evaluationStatus === 'evaluation_failed' && onRetryEvaluation && (
              <button
                type="button"
                onClick={onRetryEvaluation}
                className="rounded-xl border border-lime/40 bg-surfaceElevated px-6 py-3 font-display text-xs font-bold uppercase tracking-wider text-lime hover:bg-lime/10 transition-colors"
              >
                Retry Evaluation
              </button>
            )}
            <button
              type="button"
              onClick={onRestart}
              className="rounded-xl bg-lime px-6 py-3 font-display text-xs font-bold uppercase tracking-wider text-midnight hover:scale-[1.02] transition-transform"
            >
              Start Another Sprint
            </button>
          </div>
        </div>
      )}

      {/* Tab 2: Speed vs Composition Cadence */}
      {activeTab === 'telemetry' && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="flex flex-col gap-1 rounded-2xl border border-subtle bg-surface p-5">
              <span className="font-mono text-xs text-muted">Total Words</span>
              <span className="font-display text-2xl font-bold text-white">{metrics.wordCount}</span>
              <span className="font-mono text-[10px] text-muted">Target: {config.targetWords}w</span>
            </div>

            <div className="flex flex-col gap-1 rounded-2xl border border-subtle bg-surface p-5">
              <span className="font-mono text-xs text-muted">Composition Speed</span>
              <div className="flex items-baseline gap-1">
                <span className="font-display text-2xl font-bold text-lime">{metrics.compositionWpm}</span>
                <span className="font-mono text-xs text-muted">WPM</span>
              </div>
              <span className="font-mono text-[10px] text-muted">Target: {metrics.targetWpm} WPM</span>
            </div>

            <div className="flex flex-col gap-1 rounded-2xl border border-subtle bg-surface p-5">
              <span className="font-mono text-xs text-muted">Gross Keystroke WPM</span>
              <div className="flex items-baseline gap-1">
                <span className="font-display text-2xl font-bold text-white">{metrics.grossWpm}</span>
                <span className="font-mono text-xs text-muted">WPM</span>
              </div>
              <span className="font-mono text-[10px] text-muted">{metrics.keystrokes} total keys</span>
            </div>

            <div className="flex flex-col gap-1 rounded-2xl border border-subtle bg-surface p-5">
              <span className="font-mono text-xs text-muted">Writing Time</span>
              <span className="font-display text-2xl font-bold text-white">
                {Math.floor(metrics.elapsedSeconds / 60)}m {metrics.elapsedSeconds % 60}s
              </span>
              <span className="font-mono text-[10px] text-muted">{metrics.backspaces} corrections</span>
            </div>
          </div>

          <div className="rounded-3xl border border-subtle bg-surface p-6 shadow-xl">
            <h3 className="mb-2 font-display text-base font-bold text-white">Composition vs Transcription Speed</h3>
            <p className="font-body text-xs text-muted leading-relaxed">
              In TYPO AI Writing Arena, <strong>Composition WPM</strong> measures original thought formulated and typed in real time, distinct from transcription speed where text is simply replicated. Pasted text is excluded to maintain honest metrics.
            </p>
          </div>
        </div>
      )}

      {/* Tab 3: Diagnostic Corrections */}
      {activeTab === 'corrections' && isEvaluable && (
        <div className="flex flex-col gap-4">
          {evaluation.corrections.length === 0 ? (
            <div className="rounded-2xl border border-subtle bg-surface p-8 text-center">
              <p className="font-body text-sm text-muted">No significant grammatical or structural errors detected. Excellent craftsmanship!</p>
            </div>
          ) : (
            evaluation.corrections.map((corr, idx) => (
              <div
                key={idx}
                className="flex flex-col gap-3 rounded-2xl border border-subtle bg-surface p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-md border border-subtle bg-surfaceElevated px-2 py-0.5 font-mono text-[10px] uppercase text-lime">
                    {corr.category}
                  </span>
                  <span className="font-mono text-[10px] text-muted capitalize">{corr.severity}</span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                  <div className="flex flex-col gap-1 rounded-xl border border-rose-500/20 bg-rose-500/5 p-3">
                    <span className="font-mono text-[10px] uppercase text-rose-400">Original Excerpt</span>
                    <p className="font-body text-zinc-300 italic">&ldquo;{corr.originalExcerpt}&rdquo;</p>
                  </div>

                  <div className="flex flex-col gap-1 rounded-xl border border-lime/30 bg-lime/5 p-3">
                    <span className="font-mono text-[10px] uppercase text-lime">Recommended Refinement</span>
                    <p className="font-body text-white font-medium">&ldquo;{corr.suggestedCorrection}&rdquo;</p>
                  </div>
                </div>

                <p className="font-body text-xs text-muted">{corr.explanation}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Targeted Drills */}
      {activeTab === 'practice' && isEvaluable && (
        <div className="flex flex-col gap-4">
          {evaluation.practicePlan.map((plan, idx) => (
            <div
              key={idx}
              className="flex flex-col gap-2 rounded-2xl border border-subtle bg-surface p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-display text-sm font-bold text-white">{plan.title}</h4>
                <span className="rounded-md border border-lime/30 bg-lime/10 px-2 py-0.5 font-mono text-[10px] text-lime">
                  {plan.targetArea}
                </span>
              </div>
              <p className="font-body text-xs text-muted leading-relaxed">{plan.description}</p>
              {plan.suggestedPrompt && (
                <div className="mt-2 rounded-xl border border-subtle bg-surfaceElevated p-3 text-xs text-zinc-300">
                  <strong className="text-lime">Suggested Drill Prompt:</strong> {plan.suggestedPrompt}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Bottom Action Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-subtle pt-6">
        <Link
          to="/analytics"
          className="font-mono text-xs text-muted hover:text-white transition-colors"
        >
          View Trends in Performance Lab →
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to="/writing"
            className="rounded-xl border border-subtle bg-surfaceElevated px-5 py-3 font-display text-xs font-bold uppercase tracking-wider text-muted hover:text-white"
          >
            Writing Studio
          </Link>
          <button
            type="button"
            onClick={onRestart}
            className="rounded-xl bg-lime px-6 py-3 font-display text-xs font-bold uppercase tracking-wider text-midnight transition-transform hover:scale-105"
          >
            Start Another Sprint
          </button>
        </div>
      </div>
    </div>
  )
}
