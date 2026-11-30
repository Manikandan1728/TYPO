import { describe, it, expect, vi } from 'vitest'
import { EvaluationService } from '../src/features/writing/services/evaluationService'
import type { IEvaluationProvider, EvaluationRequest, EvaluationResult } from '../src/features/writing/types/aiEvaluation.types'

describe('EvaluationService & Provider Fallback', () => {
  const dummyRequest: EvaluationRequest = {
    sessionId: 'test-fallback',
    topicTitle: 'Sample Title',
    topicDescription: 'Sample Description',
    category: 'general',
    difficulty: 'intermediate',
    essayContent: 'This is a sample essay with sufficient content to evaluate structure.',
    targetWordCount: 50,
    totalElapsedSeconds: 120,
    activeWritingSeconds: 100,
  }

  const dummyLocalResult: EvaluationResult = {
    sessionId: 'test-fallback',
    mode: 'quick',
    evaluatedAt: 1234567890,
    evaluatorVersion: 'nlp-v1.0.0',
    providerType: 'local_nlp',
    providerLabel: 'Wordpace Local NLP Engine',
    overallScoreOutOfTen: 7.8,
    overallSummary: 'Good essay',
    lexicalMetrics: {
      typeTokenRatio: 0.7,
      averageSentenceLength: 12,
      advancedWordCount: 2,
      readabilityScore: 70,
      transitionWordCount: 1,
    },
    criteria: [],
    disclaimer: 'Practice evaluation only.',
  }

  it('uses local NLP provider by default', async () => {
    const mockLocalProvider: IEvaluationProvider = {
      evaluateEssay: vi.fn().mockResolvedValue(dummyLocalResult),
    }
    const mockApiProvider: IEvaluationProvider = {
      evaluateEssay: vi.fn(),
    }

    const service = new EvaluationService(mockLocalProvider, mockApiProvider)
    const result = await service.evaluateSession(dummyRequest, { mode: 'quick' })

    expect(result.providerType).toBe('local_nlp')
    expect(mockLocalProvider.evaluateEssay).toHaveBeenCalledWith({
      ...dummyRequest,
      mode: 'quick',
    })
    expect(mockApiProvider.evaluateEssay).not.toHaveBeenCalled()
  })

  it('falls back seamlessly to local NLP when live API fails', async () => {
    const mockLocalProvider: IEvaluationProvider = {
      evaluateEssay: vi.fn().mockResolvedValue(dummyLocalResult),
    }
    const mockApiProvider: IEvaluationProvider = {
      evaluateEssay: vi.fn().mockRejectedValue(new Error('Gateway unavailable 503')),
    }

    const service = new EvaluationService(mockLocalProvider, mockApiProvider)
    const result = await service.evaluateSession(dummyRequest, {
      mode: 'deep_ai',
      fallbackToLocal: true,
    })

    expect(result.providerType).toBe('local_nlp')
    expect(mockApiProvider.evaluateEssay).toHaveBeenCalled()
    expect(mockLocalProvider.evaluateEssay).toHaveBeenCalled()
  })
})
