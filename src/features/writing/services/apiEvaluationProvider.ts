import type {
  EvaluationRequest,
  EvaluationResult,
  IEvaluationProvider,
} from '../types/aiEvaluation.types'

export interface ServerHealthInfo {
  status: string
  aiProvider: {
    name: string
    model: string
    configured: boolean
    mode: 'deep_ai_ready' | 'quick_only'
  }
}

/**
 * Remote API Evaluation Provider.
 * Connects to the versioned backend `/api/v1/evaluations` endpoint.
 * Secure: Never embeds backend AI SDKs or private API keys in client bundles.
 */
export class ApiEvaluationProvider implements IEvaluationProvider {
  private readonly endpoint: string

  constructor(endpoint: string = '/api/v1/evaluations') {
    this.endpoint = endpoint
  }

  async checkServerHealth(): Promise<ServerHealthInfo | null> {
    try {
      const res = await fetch('/api/v1/health')
      if (!res.ok) return null
      return (await res.json()) as ServerHealthInfo
    } catch {
      return null
    }
  }

  async evaluateEssay(request: EvaluationRequest): Promise<EvaluationResult> {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 25000)

    try {
      const payload = {
        sessionId: request.sessionId,
        essayText: request.essayContent,
        topicTitle: request.topicTitle,
        topicDescription: request.topicDescription,
        category: request.category,
        difficulty: request.difficulty,
        rubricId: request.rubricId,
        mode: request.mode || 'deep_ai',
      }

      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        const errorMessage = errorData.error || response.statusText
        const err = new Error(errorMessage)
        ;(err as unknown as { code?: string }).code = errorData.code
        throw err
      }

      const data = (await response.json()) as EvaluationResult
      return data
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Deep AI evaluation timed out after 25 seconds.')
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
