import { GoogleGenAI } from '@google/genai'
import { config } from '../../../config/env.js'
import type { ValidatedEvaluationRequest } from '../schemas/evaluation.schema.js'
import { getRubricForCategory, type WritingRubric } from '../rubrics/scoringRubrics.js'
import {
  buildEvaluationSystemPrompt,
  buildEvaluationUserPrompt,
  PROMPT_VERSION,
} from '../prompts/evaluationPrompts.js'
import {
  GEMINI_RESPONSE_SCHEMA,
  type GeminiEvaluationJsonOutput,
} from '../schemas/geminiOutput.schema.js'

export interface ServerEvaluationResult {
  id: string
  sessionId: string
  mode: 'deep_ai'
  evaluatedAt: number
  evaluatorVersion: string
  providerType: 'live_api'
  providerLabel: string
  modelIdentifier: string
  rubricVersion: string
  promptVersion: string
  overallScoreOutOfTen: number
  overallSummary: string
  criteria: Array<{
    criterion: string
    title: string
    scoreOutOfTen: number
    scorePercentage: number
    weightPercentage: number
    tier: 'exemplary' | 'proficient' | 'developing' | 'needs_work'
    explanation: string
    strengths: string[]
    actionableImprovements: string[]
    examplesFound?: string[]
  }>
  corrections: Array<{
    originalExcerpt: string
    suggestedCorrection: string
    explanation: string
    category: 'grammar' | 'style' | 'mechanics' | 'vocabulary'
    severity: 'error' | 'suggestion'
    startIndex?: number
    endIndex?: number
  }>
  practicePlan: Array<{
    title: string
    description: string
    targetArea: string
    suggestedPrompt?: string
  }>
  limitations: string[]
  disclaimer: string
  processingTimeMs: number
}

function tierFromPercentage(score: number): 'exemplary' | 'proficient' | 'developing' | 'needs_work' {
  if (score >= 85) return 'exemplary'
  if (score >= 70) return 'proficient'
  if (score >= 50) return 'developing'
  return 'needs_work'
}

export class GeminiEvaluationProvider {
  private readonly aiClient: GoogleGenAI | null = null
  private readonly model: string

  constructor() {
    this.model = config.AI_MODEL || 'gemini-2.5-flash'
    if (config.isGeminiConfigured && config.GEMINI_API_KEY) {
      this.aiClient = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY })
    }
  }

  isConfigured(): boolean {
    return this.aiClient !== null
  }

  async evaluate(request: ValidatedEvaluationRequest): Promise<ServerEvaluationResult> {
    if (!this.aiClient) {
      throw new Error(
        'Gemini API is not configured on this server. Please set GEMINI_API_KEY in server/.env.',
      )
    }

    const startTime = performance.now()
    const rubric: WritingRubric = getRubricForCategory(request.category)
    const systemPrompt = buildEvaluationSystemPrompt()
    const userPrompt = buildEvaluationUserPrompt(request, rubric)

    const response = await this.aiClient.models.generateContent({
      model: this.model,
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: GEMINI_RESPONSE_SCHEMA,
        temperature: 0.2, // Low temperature for deterministic, consistent grading
      },
    })

    const rawText = response.text
    if (!rawText) {
      throw new Error('Gemini API returned an empty evaluation response.')
    }

    let parsedOutput: GeminiEvaluationJsonOutput
    try {
      parsedOutput = JSON.parse(rawText) as GeminiEvaluationJsonOutput
    } catch {
      throw new Error('Failed to parse structured JSON from Gemini API response.')
    }

    // Server-side deterministic weighted score calculation:
    // Compute total score based strictly on rubric weights; do not allow model to override
    let totalWeightedScore = 0
    const processedCriteria = rubric.criteria.map((rubricItem) => {
      const match = parsedOutput.criteria?.find((c) => c.criterion === rubricItem.criterion)
      const rawScore = match ? Math.max(0, Math.min(100, Math.round(match.score))) : 70
      const scoreOutOfTen = Math.round((rawScore / 10) * 10) / 10

      totalWeightedScore += rawScore * (rubricItem.weightPercentage / 100)

      // Verify and filter evidence excerpts against the submitted essay text
      const verifiedExcerpts = (match?.evidenceExcerpts || []).filter((ex) =>
        request.essayText.includes(ex),
      )

      return {
        criterion: rubricItem.criterion,
        title: rubricItem.title,
        scoreOutOfTen,
        scorePercentage: rawScore,
        weightPercentage: rubricItem.weightPercentage,
        tier: tierFromPercentage(rawScore),
        explanation: match?.explanation || rubricItem.description,
        strengths: match?.strengths || [],
        actionableImprovements: match?.actionableImprovements || [],
        examplesFound: verifiedExcerpts.length > 0 ? verifiedExcerpts : undefined,
      }
    })

    const overallScoreOutOfTen = Math.round((totalWeightedScore / 10) * 10) / 10

    // Verify corrections: only keep corrections whose originalExcerpt is a verbatim substring of essayText
    const verifiedCorrections = (parsedOutput.corrections || [])
      .filter((c) => c.originalExcerpt && request.essayText.includes(c.originalExcerpt))
      .map((c) => {
        const startIndex = request.essayText.indexOf(c.originalExcerpt)
        return {
          ...c,
          startIndex: startIndex !== -1 ? startIndex : undefined,
          endIndex: startIndex !== -1 ? startIndex + c.originalExcerpt.length : undefined,
        }
      })

    const processingTimeMs = Math.round(performance.now() - startTime)

    return {
      id: `eval_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      sessionId: request.sessionId,
      mode: 'deep_ai',
      evaluatedAt: Date.now(),
      evaluatorVersion: 'gemini-v2.1.0',
      providerType: 'live_api',
      providerLabel: `Google Gemini (${this.model})`,
      modelIdentifier: this.model,
      rubricVersion: rubric.version,
      promptVersion: PROMPT_VERSION,
      overallScoreOutOfTen,
      overallSummary: parsedOutput.summary,
      criteria: processedCriteria,
      corrections: verifiedCorrections,
      practicePlan: parsedOutput.practicePlan || [],
      limitations: [
        'AI evaluation provides educational guidance and contextual analysis based on the submitted text.',
        'Does not constitute formal academic accreditation or certified official exam scoring.',
      ],
      disclaimer: 'Practice evaluation only. Does not represent official exam scoring.',
      processingTimeMs,
    }
  }
}
