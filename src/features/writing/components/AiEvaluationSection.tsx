import { useState, useEffect, useCallback } from 'react'
import type { CompletedSession } from '../types/writing.types'
import type { EvaluationRequest, EvaluationResult, EvaluationMode } from '../types/aiEvaluation.types'
import { evaluationService } from '../services/evaluationService'
import { EvaluationCriterionCard } from './EvaluationCriterionCard'
import { EvaluationLoadingState } from './EvaluationLoadingState'
import { EvaluationErrorState } from './EvaluationErrorState'
import { AnnotatedEssayView } from './AnnotatedEssayView'

interface AiEvaluationSectionProps {
  session: CompletedSession
}

export function AiEvaluationSection({ session }: AiEvaluationSectionProps) {
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(session.evaluation || null)
  const [selectedMode, setSelectedMode] = useState<EvaluationMode>(session.evaluation?.mode || 'quick')
  const [isLoading, setIsLoading] = useState<boolean>(!session.evaluation)
  const [error, setError] = useState<string | null>(null)
  const [activeCorrectionFilter, setActiveCorrectionFilter] = useState<'all' | 'grammar' | 'style' | 'mechanics' | 'vocabulary'>('all')
  const [showConsentModal, setShowConsentModal] = useState(false)
  const [serverHealth, setServerHealth] = useState<{ configured: boolean; model: string } | null>(null)

  useEffect(() => {
    evaluationService.checkServerHealth().then((health) => {
      if (health) {
        setServerHealth({
          configured: health.aiProvider.configured,
          model: health.aiProvider.model,
        })
      }
    })
  }, [])

  const executeEvaluation = useCallback(
    async (mode: EvaluationMode) => {
      setIsLoading(true)
      setError(null)
      setSelectedMode(mode)

      const request: EvaluationRequest = {
        sessionId: session.id,
        topicTitle: session.topic.title,
        topicDescription: session.topic.description,
        category: session.topic.category,
        difficulty: session.topic.difficulty,
        essayContent: session.content,
        targetWordCount: session.config.wordTarget,
        totalElapsedSeconds: session.metrics.totalElapsedSeconds,
        activeWritingSeconds: session.metrics.activeWritingSeconds,
        mode,
      }

      try {
        const result = await evaluationService.evaluateSession(request, {
          mode,
          fallbackToLocal: true,
        })
        setEvaluation(result)
      } catch (err) {
        console.error('Wordpace: Evaluation failed', err)
        setError(err instanceof Error ? err.message : 'Evaluation service encountered an error.')
      } finally {
        setIsLoading(false)
      }
    },
    [session],
  )

  useEffect(() => {
    let cancelled = false
    if (!session.evaluation) {
      const request: EvaluationRequest = {
        sessionId: session.id,
        topicTitle: session.topic.title,
        topicDescription: session.topic.description,
        category: session.topic.category,
        difficulty: session.topic.difficulty,
        essayContent: session.content,
        targetWordCount: session.config.wordTarget,
        totalElapsedSeconds: session.metrics.totalElapsedSeconds,
        activeWritingSeconds: session.metrics.activeWritingSeconds,
        mode: 'quick',
      }

      evaluationService
        .evaluateSession(request, { mode: 'quick' })
        .then((result) => {
          if (!cancelled) {
            setEvaluation(result)
            setIsLoading(false)
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : 'Evaluation service encountered an error.')
            setIsLoading(false)
          }
        })
    }
    return () => {
      cancelled = true
    }
  }, [session])

  const handleDeepAiClick = () => {
    // If not configured, explain setup
    if (serverHealth && !serverHealth.configured) {
      setError(
        'Deep AI Analysis requires a valid GEMINI_API_KEY configured in server/.env. Quick Analysis remains fully operational offline.',
      )
      return
    }
    // Show transmission disclosure consent dialog
    setShowConsentModal(true)
  }

  const handleConfirmDeepAi = () => {
    setShowConsentModal(false)
    executeEvaluation('deep_ai')
  }

  if (isLoading) {
    return <EvaluationLoadingState />
  }

  return (
    <div className="space-y-6">
      {/* Evaluation Mode Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-subtle bg-surface p-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-wider text-muted">
            Evaluation Method
          </span>
          <h4 className="font-display text-sm font-bold text-white">
            {evaluation?.mode === 'deep_ai' ? 'Deep AI Analysis' : 'Quick Analysis (Local NLP)'}
          </h4>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => executeEvaluation('quick')}
            className={`rounded px-3 py-1.5 font-mono text-xs font-semibold transition-all ${
              selectedMode === 'quick' && evaluation?.mode === 'quick'
                ? 'bg-lime text-midnight'
                : 'border border-subtle text-muted hover:text-white'
            }`}
          >
            Quick Analysis (Local)
          </button>
          <button
            type="button"
            onClick={handleDeepAiClick}
            className={`rounded px-3 py-1.5 font-mono text-xs font-semibold transition-all ${
              selectedMode === 'deep_ai' && evaluation?.mode === 'deep_ai'
                ? 'bg-lime text-midnight'
                : 'border border-subtle text-muted hover:text-white'
            }`}
          >
            Deep AI Analysis (Gemini)
          </button>
        </div>
      </div>

      {error && (
        <EvaluationErrorState
          errorMessage={error}
          onRetry={() => executeEvaluation(selectedMode)}
        />
      )}

      {/* External Transmission Consent Modal */}
      {showConsentModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-md animate-fade-in"
        >
          <div className="w-full max-w-md rounded-xl border border-subtle bg-surface p-6 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-white">
              Confirm Deep AI Analysis
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Deep AI Analysis securely transmits your essay text to the configured Google Gemini API model ({serverHealth?.model || 'gemini-2.5-flash'}) for contextual semantic analysis, structured rubric scoring, and evidence-grounded feedback.
            </p>
            <div className="mt-4 rounded border border-subtle/60 bg-surface-elevated p-3 text-[11px] font-mono text-white/80">
              🔒 No personal identifiers are transmitted. Evaluation results are stored only in your local browser history.
            </div>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowConsentModal(false)}
                className="rounded border border-subtle px-4 py-2 font-mono text-xs text-muted hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeepAi}
                className="rounded bg-lime px-4 py-2 font-mono text-xs font-semibold text-midnight hover:brightness-110"
              >
                Proceed with Deep AI
              </button>
            </div>
          </div>
        </div>
      )}

      {evaluation && (
        <>
          {/* Overview Card */}
          <div className="rounded-lg border border-subtle bg-surface-elevated/40 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-subtle pb-6">
              <div className="max-w-xl">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs uppercase tracking-widest text-lime">
                    {evaluation.mode === 'deep_ai' ? 'Generative AI Assessment' : 'Heuristic NLP Report'}
                  </span>
                  <span className="rounded bg-surface-elevated px-2 py-0.5 font-mono text-[10px] text-muted border border-subtle">
                    {evaluation.providerLabel}
                  </span>
                </div>
                <h3 className="mt-1 font-display text-xl font-bold text-white">
                  Qualitative Writing Analysis
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-white/90">
                  {evaluation.overallSummary}
                </p>
              </div>

              <div className="flex flex-col items-center justify-center rounded-lg border border-subtle bg-surface p-4 text-center min-w-[140px]">
                <span className="font-mono text-xs uppercase tracking-wider text-muted">
                  Overall Score
                </span>
                <div className="mt-1 font-mono text-3xl font-bold text-lime">
                  {evaluation.overallScoreOutOfTen != null ? evaluation.overallScoreOutOfTen.toFixed(1) : '—'}
                  <span className="text-sm font-normal text-muted">/10</span>
                </div>
                {evaluation.overallBandScore && (
                  <span className="mt-1.5 rounded-full bg-lime/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-lime border border-lime/30 text-center max-w-[150px]">
                    {evaluation.overallBandScore}
                  </span>
                )}
              </div>
            </div>

            {/* Lexical & Structural Metrics Grid */}
            {evaluation.lexicalMetrics && (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded border border-subtle bg-surface p-3">
                  <span className="block font-mono text-[10px] uppercase text-muted">Lexical Diversity</span>
                  <span className="mt-1 block font-mono text-base font-bold text-white">
                    {(evaluation.lexicalMetrics.typeTokenRatio * 100).toFixed(0)}% TTR
                  </span>
                </div>
                <div className="rounded border border-subtle bg-surface p-3">
                  <span className="block font-mono text-[10px] uppercase text-muted">Avg Sentence Length</span>
                  <span className="mt-1 block font-mono text-base font-bold text-white">
                    {evaluation.lexicalMetrics.averageSentenceLength} words
                  </span>
                </div>
                <div className="rounded border border-subtle bg-surface p-3">
                  <span className="block font-mono text-[10px] uppercase text-muted">Readability Ease</span>
                  <span className="mt-1 block font-mono text-base font-bold text-white">
                    {evaluation.lexicalMetrics.readabilityScore}/100
                  </span>
                </div>
                <div className="rounded border border-subtle bg-surface p-3">
                  <span className="block font-mono text-[10px] uppercase text-muted">Cohesive Transitions</span>
                  <span className="mt-1 block font-mono text-base font-bold text-white">
                    {evaluation.lexicalMetrics.transitionWordCount} markers
                  </span>
                </div>
              </div>
            )}

            {/* Limitations Notice */}
            {evaluation.limitations && evaluation.limitations.length > 0 && (
              <div className="mt-4 rounded bg-surface p-3 border border-subtle text-[11px] text-muted space-y-1">
                <span className="font-mono uppercase font-semibold text-white/70 block">Evaluation Scope & Limitations:</span>
                <ul className="list-disc pl-4 space-y-0.5">
                  {evaluation.limitations.map((lim, idx) => (
                    <li key={idx}>{lim}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Mandatory Practice Disclaimer */}
            <div className="mt-5 rounded border border-subtle/60 bg-surface/40 p-3 text-center">
              <p className="font-mono text-[11px] text-muted">
                ℹ️ {evaluation.disclaimer}
              </p>
            </div>
          </div>

          {/* Deep AI Corrections & Annotated View */}
          {evaluation.corrections && evaluation.corrections.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="font-display text-base font-semibold text-white">
                  Contextual Corrections & Stylistic Refinements ({evaluation.corrections.length})
                </h4>
                <div className="flex items-center gap-1.5 font-mono text-xs">
                  {(['all', 'grammar', 'style', 'mechanics', 'vocabulary'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCorrectionFilter(cat)}
                      className={`rounded px-2.5 py-1 capitalize transition-colors ${
                        activeCorrectionFilter === cat
                          ? 'bg-white text-midnight font-bold'
                          : 'border border-subtle text-muted hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <AnnotatedEssayView
                content={session.content}
                corrections={evaluation.corrections}
                activeFilter={activeCorrectionFilter}
              />
            </div>
          )}

          {/* Personalized Practice Plan */}
          {evaluation.practicePlan && evaluation.practicePlan.length > 0 && (
            <div className="rounded-lg border border-subtle bg-surface p-5 space-y-3">
              <h4 className="font-display text-base font-semibold text-white">
                Targeted Practice Plan
              </h4>
              <div className="grid gap-3 sm:grid-cols-2">
                {evaluation.practicePlan.map((plan, idx) => (
                  <div key={idx} className="rounded border border-subtle bg-surface-elevated/40 p-3">
                    <span className="font-mono text-[10px] text-lime uppercase tracking-wider block">
                      Target Area: {plan.targetArea}
                    </span>
                    <h5 className="font-display text-sm font-bold text-white mt-1">
                      {plan.title}
                    </h5>
                    <p className="text-xs text-muted mt-1 leading-relaxed">
                      {plan.description}
                    </p>
                    {plan.suggestedPrompt && (
                      <div className="mt-2 text-[11px] font-mono text-white/70 bg-surface p-2 rounded border border-subtle">
                        💡 Suggested Prompt: "{plan.suggestedPrompt}"
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Criteria Breakdown */}
          <div>
            <h4 className="font-display text-base font-semibold text-white mb-3">
              Detailed Criteria Breakdown ({evaluation.criteria.length} Dimensions)
            </h4>
            <div className="space-y-3">
              {evaluation.criteria.map((criterion, idx) => (
                <EvaluationCriterionCard
                  key={criterion.criterion}
                  criterion={criterion}
                  defaultExpanded={idx === 0}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
