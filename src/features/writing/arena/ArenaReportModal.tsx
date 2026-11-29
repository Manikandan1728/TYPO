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
}

export function ArenaReportModal({
  topic,
  config,
  metrics,
  evaluation,
  onRestart,
}: ArenaReportModalProps) {
  const [activeTab, setActiveTab] = useState<'rubric' | 'telemetry' | 'corrections' | 'practice'>('rubric')

  const score = Math.round(evaluation.overallScoreOutOfTen * 10)
  const band = (evaluation.overallScoreOutOfTen * 0.9).toFixed(1)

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
            <span className="h-2 w-2 rounded-full bg-lime" />
            <span className="font-mono text-xs uppercase tracking-widest text-lime">Evaluation Report</span>
            <span className="font-mono text-xs text-muted">· {topic.category}</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {topic.title}
          </h1>
          <p className="font-body text-xs text-muted leading-relaxed line-clamp-2 max-w-2xl">
            {evaluation.overallSummary}
          </p>
        </div>

        {/* Overall Score Badge */}
        <div className="flex items-center gap-6 rounded-2xl border border-subtle bg-surfaceElevated p-4 sm:p-5 shrink-0">
          <div className="flex flex-col items-center">
            <span className="font-mono text-[10px] uppercase text-muted">AI Score</span>
            <div className="flex items-baseline gap-1">
              <span className="font-display text-4xl font-extrabold text-lime">{score}</span>
              <span className="font-mono text-xs text-muted">/100</span>
            </div>
          </div>
          <div className="h-10 w-px bg-subtle" />
          <div className="flex flex-col items-center">
            <span className="font-mono text-[10px] uppercase text-muted">Exam Band</span>
            <span className="font-display text-2xl font-bold text-white">{band}</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-subtle font-display text-xs font-bold uppercase tracking-wider">
        <button
          type="button"
          onClick={() => setActiveTab('rubric')}
          className={`border-b-2 px-5 py-3 transition-colors ${
            activeTab === 'rubric' ? 'border-lime text-lime' : 'border-transparent text-muted hover:text-white'
          }`}
        >
          8-Dimension Rubric
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('telemetry')}
          className={`border-b-2 px-5 py-3 transition-colors ${
            activeTab === 'telemetry' ? 'border-lime text-lime' : 'border-transparent text-muted hover:text-white'
          }`}
        >
          Speed & Composition Cadence
        </button>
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
      </div>

      {/* Tab 1: 8-Dimension Rubric & Radar Chart */}
      {activeTab === 'rubric' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Radar Chart Visualizer */}
          <div className="flex flex-col items-center justify-center rounded-3xl border border-subtle bg-surface p-6 shadow-xl lg:col-span-5">
            <span className="mb-2 font-mono text-xs uppercase tracking-wider text-muted">Holistic Dimensions</span>
            <ArenaRadarChart criteria={evaluation.criteria} size={300} />
            <span className="mt-4 text-center font-mono text-[10px] text-muted/70">
              Evaluated against 8 weighted criteria using {evaluation.providerLabel}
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
              </div>
            ))}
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
      {activeTab === 'corrections' && (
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
      {activeTab === 'practice' && (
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
