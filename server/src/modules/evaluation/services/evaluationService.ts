import { config } from '../../../config/env.js'
import { GeminiEvaluationProvider, type ServerEvaluationResult } from '../providers/geminiProvider.js'
import { MockEvaluationProvider } from '../providers/mockProvider.js'
import type { ValidatedEvaluationRequest } from '../schemas/evaluation.schema.js'

export class EvaluationService {
  private readonly geminiProvider = new GeminiEvaluationProvider()
  private readonly mockProvider = new MockEvaluationProvider()

  // Track in-flight evaluations to deduplicate identical concurrent requests
  private readonly inFlightRequests = new Map<string, Promise<ServerEvaluationResult>>()

  isDeepAiAvailable(): boolean {
    if (config.AI_PROVIDER === 'mock') return true
    return this.geminiProvider.isConfigured()
  }

  getProviderInfo(): { provider: string; model: string; isConfigured: boolean } {
    return {
      provider: config.AI_PROVIDER,
      model: config.AI_MODEL,
      isConfigured: this.isDeepAiAvailable(),
    }
  }

  async evaluate(request: ValidatedEvaluationRequest): Promise<ServerEvaluationResult> {
    const dedupeKey = `${request.sessionId}_${request.essayText.length}`
    const existing = this.inFlightRequests.get(dedupeKey)
    if (existing) {
      return existing
    }

    const evaluationPromise = (async () => {
      if (config.AI_PROVIDER === 'mock') {
        return this.mockProvider.evaluate(request)
      }

      if (!this.geminiProvider.isConfigured()) {
        throw new Error(
          'Deep AI Evaluation is currently unavailable because the server does not have GEMINI_API_KEY configured in server/.env.',
        )
      }

      return this.geminiProvider.evaluate(request)
    })()

    this.inFlightRequests.set(dedupeKey, evaluationPromise)

    try {
      return await evaluationPromise
    } finally {
      this.inFlightRequests.delete(dedupeKey)
    }
  }
}

export const evaluationService = new EvaluationService()
