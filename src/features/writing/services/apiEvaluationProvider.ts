import type {
  EvaluationRequest,
  EvaluationResult,
  IEvaluationProvider,
} from '../types/aiEvaluation.types'

/**
 * Remote API Evaluation Provider.
 * Connects to future backend gateway `/api/evaluate`.
 * Secure: Never embeds backend AI SDKs or private API keys in client bundles.
 * Gracefully reports when backend is not configured or reachable.
 */
export class ApiEvaluationProvider implements IEvaluationProvider {
  private readonly endpoint: string

  constructor(endpoint: string = '/api/evaluate') {
    this.endpoint = endpoint
  }

  async evaluateEssay(request: EvaluationRequest): Promise<EvaluationResult> {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 15000)

    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
        signal: controller.signal,
      })

      if (!response.ok) {
        throw new Error(
          `Server evaluation gateway returned HTTP ${response.status}: ${response.statusText}`,
        )
      }

      const data = (await response.json()) as EvaluationResult
      return data
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Evaluation gateway timed out after 15 seconds.')
      }
      throw err instanceof Error
        ? err
        : new Error('Unknown error communicating with evaluation gateway.')
    } finally {
      clearTimeout(timeoutId)
    }
  }
}

export const apiEvaluationProvider = new ApiEvaluationProvider()
