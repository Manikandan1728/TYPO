import { useState } from 'react'
import type { ArenaConfig, ArenaTopic, ArenaMetrics, ArenaEvaluationResult } from '../features/writing/arena/types'
import { ArenaSetupModal } from '../features/writing/arena/ArenaSetupModal'
import { ArenaTopicCard } from '../features/writing/arena/ArenaTopicCard'
import { ArenaEditor } from '../features/writing/arena/ArenaEditor'
import { ArenaReportModal } from '../features/writing/arena/ArenaReportModal'
import { useAuth } from '../features/auth/hooks/useAuth'

type ArenaState = 'CONFIG' | 'TOPIC_PREVIEW' | 'WRITING' | 'EVALUATING' | 'REPORT'

export function WritingArenaPage() {
  const { isAuthenticated } = useAuth()

  const [state, setState] = useState<ArenaState>('CONFIG')
  const [config, setConfig] = useState<ArenaConfig>({
    category: 'technology',
    difficulty: 'intermediate',
    targetWords: 300,
    durationMinutes: 15,
  })

  const [topic, setTopic] = useState<ArenaTopic | null>(null)
  const [regenerationsLeft, setRegenerationsLeft] = useState(3)
  const [isTopicLoading, setIsTopicLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [completedMetrics, setCompletedMetrics] = useState<ArenaMetrics | null>(null)
  const [evaluation, setEvaluation] = useState<ArenaEvaluationResult | null>(null)

  // Generate topic from backend
  const fetchTopic = async (cfg: ArenaConfig) => {
    setIsTopicLoading(true)
    setErrorMessage(null)
    try {
      const res = await fetch('/api/v1/topics/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: cfg.category,
          difficulty: cfg.difficulty,
        }),
      })

      if (!res.ok) {
        throw new Error(`Failed to generate topic: ${res.statusText}`)
      }

      const data = await res.json()
      setTopic({
        id: data.id || `topic_${Date.now()}`,
        title: data.title,
        description: data.description,
        category: data.category || cfg.category,
        difficulty: data.difficulty || cfg.difficulty,
        writingGuidance: data.writingGuidance || [],
        isAiGenerated: Boolean(data.isAiGenerated),
      })
      setState('TOPIC_PREVIEW')
    } catch (err: unknown) {
      console.error('Topic generation error:', err)
      // Robust client fallback
      setTopic({
        id: `topic_fallback_${Date.now()}`,
        title: `The Societal Implications of ${cfg.category.toUpperCase()} in the Digital Era`,
        description: `Analyze the foundational paradigm shifts occurring within ${cfg.category}. How should modern governance and individual ethics adapt to systemic acceleration?`,
        category: cfg.category,
        difficulty: cfg.difficulty,
        writingGuidance: [
          'Formulate an explicit, defensible thesis in your introduction.',
          'Develop coherent analytical paragraphs backed by contextual examples.',
          'Consider counter-perspectives before articulating your synthesis.',
        ],
        isAiGenerated: false,
      })
      setState('TOPIC_PREVIEW')
    } finally {
      setIsTopicLoading(false)
    }
  }

  const handleConfigConfirm = (newConfig: ArenaConfig) => {
    setConfig(newConfig)
    fetchTopic(newConfig)
  }

  const handleRegenerate = () => {
    if (regenerationsLeft <= 0) return
    setRegenerationsLeft((r) => r - 1)
    fetchTopic(config)
  }

  const handleCompleteWriting = async (essayText: string, metrics: ArenaMetrics) => {
    setCompletedMetrics(metrics)
    setState('EVALUATING')

    try {
      // 1. Submit to Gemini 8-Dimension Evaluation
      const evalRes = await fetch('/api/v1/evaluations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: `arena_${Date.now()}`,
          essayText,
          topicTitle: topic?.title || 'Original Essay',
          topicDescription: topic?.description || '',
          category: config.category,
          difficulty: config.difficulty,
          mode: 'deep_ai',
        }),
      })

      let evalData: ArenaEvaluationResult
      if (evalRes.ok) {
        evalData = await evalRes.json()
      } else {
        const errorData = await evalRes.json().catch(() => ({}))
        evalData = {
          id: `eval_err_${Date.now()}`,
          evaluationStatus: 'evaluation_failed',
          isEvaluable: false,
          evaluabilityReason: errorData.error || 'Evaluation service was unable to complete the request. Please try again.',
          overallScoreOutOfTen: null,
          overallSummary: errorData.error || 'Deep AI evaluation encountered an issue.',
          criteria: [],
          corrections: [],
          practicePlan: [],
          providerLabel: 'Evaluation Gateway',
          modelIdentifier: 'none',
          processingTimeMs: 0,
        }
      }

      setEvaluation(evalData)

      // 2. Persist writing session if authenticated
      if (isAuthenticated) {
        try {
          await fetch('/api/v1/writing/sessions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'XMLHttpRequest',
            },
            credentials: 'include',
            body: JSON.stringify({
              topic: topic?.title || 'AI Arena Sprint',
              category: config.category,
              difficulty: config.difficulty,
              essayText,
              duration: metrics.elapsedSeconds,
              evaluationStatus: evalData.evaluationStatus || (evalData.isEvaluable === false ? 'non_evaluable' : 'evaluated'),
              isEvaluable: evalData.isEvaluable !== false,
              metrics: {
                wordCount: metrics.wordCount,
                words: metrics.wordCount,
                compositionWpm: metrics.compositionWpm,
                grossWpm: metrics.grossWpm,
                keystrokes: metrics.keystrokes,
                pastedChars: metrics.pastedChars,
                overallScore: evalData.overallScoreOutOfTen !== null ? Math.round(evalData.overallScoreOutOfTen * 10) : null,
              },
            }),
          })
        } catch (saveErr) {
          console.warn('Could not persist session to cloud:', saveErr)
        }
      }

      setState('REPORT')
    } catch (err: unknown) {
      console.error('Evaluation processing failure:', err)
      setErrorMessage('Evaluation processing encountered an issue. Returning to report.')
      setState('REPORT')
    }
  }

  const handleRestart = () => {
    setState('CONFIG')
    setTopic(null)
    setRegenerationsLeft(3)
    setCompletedMetrics(null)
    setEvaluation(null)
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-midnight">
      {errorMessage && (
        <div className="mx-auto max-w-3xl p-4">
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
            {errorMessage}
          </div>
        </div>
      )}

      {/* State 1: Configuration Modal */}
      <ArenaSetupModal
        isOpen={state === 'CONFIG'}
        isLoading={isTopicLoading}
        initialConfig={config}
        onConfirm={handleConfigConfirm}
      />

      {/* State 2: Topic Preview Card */}
      {state === 'TOPIC_PREVIEW' && topic && (
        <div className="flex items-center justify-center px-4 py-12">
          <ArenaTopicCard
            topic={topic}
            config={config}
            regenerationsLeft={regenerationsLeft}
            isRegenerating={isTopicLoading}
            onRegenerate={handleRegenerate}
            onStart={() => setState('WRITING')}
            onReconfigure={() => setState('CONFIG')}
          />
        </div>
      )}

      {/* State 3: Real-Time Writing Editor */}
      {state === 'WRITING' && topic && (
        <ArenaEditor
          topic={topic}
          config={config}
          onComplete={handleCompleteWriting}
          onAbandon={handleRestart}
        />
      )}

      {/* State 4: Evaluating Spinner */}
      {state === 'EVALUATING' && (
        <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center p-8 text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-lime border-t-transparent" />
            <h2 className="font-display text-2xl font-bold text-white">Analyzing Your Original Composition</h2>
            <p className="font-body text-xs text-muted max-w-md">
              Evaluating your essay across 8 holistic dimensions including topic relevance, argumentation, grammar, and coherence with Gemini...
            </p>
          </div>
        </div>
      )}

      {/* State 5: Performance Report Modal */}
      {state === 'REPORT' && topic && completedMetrics && evaluation && (
        <ArenaReportModal
          topic={topic}
          config={config}
          metrics={completedMetrics}
          evaluation={evaluation}
          onRestart={handleRestart}
        />
      )}

      {/* Fallback if evaluation failed in REPORT state */}
      {state === 'REPORT' && !evaluation && (
        <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
          <p className="text-sm text-muted mb-4">
            We couldn&apos;t load the AI evaluation report for this sprint.
          </p>
          <button
            type="button"
            onClick={handleRestart}
            className="rounded-lg bg-lime px-5 py-2.5 text-sm font-semibold text-midnight hover:bg-lime/90 transition-colors"
          >
            Start New Sprint
          </button>
        </div>
      )}
    </div>
  )
}
