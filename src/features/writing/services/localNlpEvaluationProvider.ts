import type {
  EvaluationRequest,
  EvaluationResult,
  IEvaluationProvider,
} from '../types/aiEvaluation.types'
import { evaluateEssayLocally } from '../engine/nlpEngine'

/**
 * Local NLP Evaluation Provider.
 * Fully client-side, explainable, zero-latency, and zero credential requirement.
 */
export class LocalNlpEvaluationProvider implements IEvaluationProvider {
  async evaluateEssay(request: EvaluationRequest): Promise<EvaluationResult> {
    // Small microtask yield to allow smooth UI transitions / loading skeletons
    await new Promise((resolve) => setTimeout(resolve, 350))
    return evaluateEssayLocally(request)
  }
}

export const localNlpEvaluationProvider = new LocalNlpEvaluationProvider()
