import { useState, useEffect, useCallback } from 'react'
import type { CompletedSession } from '../types/writing.types'
import type { EvaluationRequest, EvaluationResult } from '../types/aiEvaluation.types'
import { evaluationService } from '../services/evaluationService'
import { EvaluationCriterionCard } from './EvaluationCriterionCard'
import { EvaluationLoadingState } from './EvaluationLoadingState'
import { EvaluationErrorState } from './EvaluationErrorState'

interface AiEvaluationSectionProps {
  session: CompletedSession
}

export function AiEvaluationSection({ session }: AiEvaluationSectionProps) {
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(session.evaluation || null)
  const [isLoading, setIsLoading] = useState<boolean>(!session.evaluation)
  const [error, setError] = useState<string | null>(null)

  const runEvaluation = useCallback(async () => {
    setIsLoading(true)
    setError(null)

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
    }

    try {
      const result = await evaluationService.evaluateSession(request)
      setEvaluation(result)
    } catch (err) {
      console.error('Wordpace: Evaluation failed', err)
      setError(err instanceof Error ? err.message : 'Evaluation service encountered an error.')
    } finally {
      setIsLoading(false)
    }
  }, [session])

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
      }

      evaluationService
        .evaluateSession(request)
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

  if (isLoading) {
    return <EvaluationLoadingState />
  }

  if (error) {
    return <EvaluationErrorState errorMessage={error} onRetry={runEvaluation} />
  }

  if (!evaluation) {
    return null
  }

  return (
    <div className="space-y-6">
      {/* Overview Card */}
      <div className="rounded-lg border border-subtle bg-surface-elevated/40 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-subtle pb-6">
          <div className="max-w-xl">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs uppercase tracking-widest text-lime">
                AI & NLP Evaluation Report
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
              {evaluation.overallScoreOutOfTen.toFixed(1)}
              <span className="text-sm font-normal text-muted">/10</span>
            </div>
            {evaluation.overallBandScore && (
              <span className="mt-1.5 rounded-full bg-lime/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-lime border border-lime/30">
                {evaluation.overallBandScore}
              </span>
            )}
          </div>
        </div>

        {/* Lexical & Structural Metrics Grid */}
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

        {/* Mandatory Exam & Practice Disclaimer */}
        <div className="mt-5 rounded border border-subtle/60 bg-surface/40 p-3 text-center">
          <p className="font-mono text-[11px] text-muted">
            ℹ️ {evaluation.disclaimer}
          </p>
        </div>
      </div>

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
    </div>
  )
}
