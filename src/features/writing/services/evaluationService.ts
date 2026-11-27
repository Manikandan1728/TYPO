import type {
  EvaluationRequest,
  EvaluationResult,
  IEvaluationProvider,
} from '../types/aiEvaluation.types'
import { localNlpEvaluationProvider } from './localNlpEvaluationProvider'
import { apiEvaluationProvider } from './apiEvaluationProvider'
import { localWritingRepository } from './writingRepository'

export interface EvaluationServiceOptions {
  preferLiveApi?: boolean
  fallbackToLocal?: boolean
}

/**
 * Evaluation Orchestrator Service.
 * Manages provider selection, resilient fallback to local explainable NLP,
 * and automatic persistence to the writing repository.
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

  async evaluateSession(
    request: EvaluationRequest,
    options: EvaluationServiceOptions = { preferLiveApi: false, fallbackToLocal: true },
  ): Promise<EvaluationResult> {
    let result: EvaluationResult

    if (options.preferLiveApi) {
      try {
        result = await this.apiProvider.evaluateEssay(request)
      } catch (err) {
        if (!options.fallbackToLocal) {
          throw err
        }
        console.warn(
          'Wordpace: Live AI evaluation gateway unavailable. Falling back to local NLP engine.',
          err,
        )
        result = await this.localProvider.evaluateEssay(request)
      }
    } else {
      result = await this.localProvider.evaluateEssay(request)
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
