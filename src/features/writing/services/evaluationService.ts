import type {
  EvaluationRequest,
  EvaluationResult,
  IEvaluationProvider,
  EvaluationMode,
} from '../types/aiEvaluation.types'
import { localNlpEvaluationProvider } from './localNlpEvaluationProvider'
import { apiEvaluationProvider, type ServerHealthInfo } from './apiEvaluationProvider'
import { localWritingRepository } from './writingRepository'

export interface EvaluationServiceOptions {
  mode?: EvaluationMode
  fallbackToLocal?: boolean
}

/**
 * Evaluation Orchestrator Service.
 * Manages mode selection:
 * - 'quick': Local deterministic heuristic NLP analysis (offline, 0 network activity).
 * - 'deep_ai': Server-side Generative AI analysis with structured rubric scoring and verified excerpts.
 * Persists results and provides transparent fallback handling.
 */
export class EvaluationService {
  private readonly localProvider: IEvaluationProvider
  private readonly apiProvider: IEvaluationProvider

  constructor(
    localProvider: IEvaluationProvider = localNlpEvaluationProvider,
    apiProvider: IEvaluationProvider = apiEvaluationProvider,
  ) {
    this.localProvider = localProvider
    this.apiProvider = apiProvider
  }

  async checkServerHealth(): Promise<ServerHealthInfo | null> {
    if ('checkServerHealth' in this.apiProvider && typeof (this.apiProvider as unknown as { checkServerHealth: () => Promise<ServerHealthInfo | null> }).checkServerHealth === 'function') {
      return (this.apiProvider as unknown as { checkServerHealth: () => Promise<ServerHealthInfo | null> }).checkServerHealth()
    }
    return null
  }

  async evaluateSession(
    request: EvaluationRequest,
    options: EvaluationServiceOptions = { mode: 'quick', fallbackToLocal: true },
  ): Promise<EvaluationResult> {
    const mode = options.mode || 'quick'
    let result: EvaluationResult

    if (mode === 'deep_ai') {
      try {
        result = await this.apiProvider.evaluateEssay({ ...request, mode: 'deep_ai' })
      } catch (err) {
        if (!options.fallbackToLocal) {
          throw err
        }
        console.warn(
          'Wordpace: Deep AI gateway request failed. Falling back to Quick Analysis (Local NLP).',
          err,
        )
        // Explicitly label fallback result so user is never misled
        const localResult = await this.localProvider.evaluateEssay({ ...request, mode: 'quick' })
        result = {
          ...localResult,
          limitations: [
            'Deep AI Analysis was unavailable. Displaying Quick Analysis heuristics instead.',
            ...(localResult.limitations || []),
          ],
        }
      }
    } else {
      result = await this.localProvider.evaluateEssay({ ...request, mode: 'quick' })
    }

    // Persist evaluation result alongside the completed session in repository
    try {
      await localWritingRepository.updateSessionEvaluation(request.sessionId, result)
    } catch (persistErr) {
      console.warn('Wordpace: Non-fatal error persisting evaluation to session', persistErr)
    }

    return result
  }
}

export const evaluationService = new EvaluationService()
