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
  geminiEvaluationOutputZodSchema,
  type GeminiEvaluationJsonOutput,
} from '../schemas/geminiOutput.schema.js'
import {
  assessContentEvaluability,
  type EvaluabilityStatus,
} from '../services/evaluabilityAssessment.js'

export interface ServerCriterionResult {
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
}

export interface ServerCorrectionResult {
  originalExcerpt: string
  suggestedCorrection: string
  explanation: string
  category: 'grammar' | 'style' | 'mechanics' | 'vocabulary'
  severity: 'error' | 'suggestion'
  startIndex?: number
  endIndex?: number
}

export interface ServerPracticePlanItem {
  title: string
  description: string
  targetArea: string
  suggestedPrompt?: string
}

export interface ServerEvaluationResult {
  id: string
  sessionId: string
  mode: 'deep_ai'
  evaluationStatus: EvaluabilityStatus
  isEvaluable: boolean
  evaluabilityReason?: string
  evaluatedAt: number
  evaluatorVersion: string
  providerType: 'live_api'
  providerLabel: string
  modelIdentifier: string
  rubricVersion: string
  promptVersion: string
  overallScoreOutOfTen: number | null
  overallSummary: string
  criteria: ServerCriterionResult[]
  corrections: ServerCorrectionResult[]
  practicePlan: ServerPracticePlanItem[]
  limitations: string[]
  disclaimer: string
  processingTimeMs: number
}

export function tierFromPercentage(score: number): 'exemplary' | 'proficient' | 'developing' | 'needs_work' {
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
      this.aiClient = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY, apiVersion: 'v1beta' })
    }
  }

  isConfigured(): boolean {
    return this.aiClient !== null
  }

  async evaluate(request: ValidatedEvaluationRequest): Promise<ServerEvaluationResult> {
    const startTime = performance.now()
    const rubric: WritingRubric = getRubricForCategory(request.category)

    // 1. Deterministic Content Evaluability Assessment (Task 2)
    const evaluability = assessContentEvaluability(request.essayText)
    if (!evaluability.isEvaluable) {
      const processingTimeMs = Math.round(performance.now() - startTime)
      return {
        id: `eval_noneval_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        sessionId: request.sessionId,
        mode: 'deep_ai',
        evaluationStatus: evaluability.status,
        isEvaluable: false,
        evaluabilityReason: evaluability.reason,
        evaluatedAt: Date.now(),
        evaluatorVersion: 'typo-eval-v2.2.0',
        providerType: 'live_api',
        providerLabel: `TYPO Evaluability Gateway (${this.model})`,
        modelIdentifier: this.model,
        rubricVersion: rubric.version,
        promptVersion: PROMPT_VERSION,
        overallScoreOutOfTen: null,
        overallSummary: evaluability.reason || 'The submission cannot be evaluated because it does not contain sufficient intelligible writing.',
        criteria: [],
        corrections: [],
        practicePlan: [],
        limitations: [
          'Submissions must contain coherent natural language to produce rubric evaluations.',
          'Typing speed and keystroke metrics are preserved independently in your session record.',
        ],
        disclaimer: 'Practice evaluation only. Does not represent official exam scoring.',
        processingTimeMs,
      }
    }

    if (!this.aiClient) {
      throw new Error(
        'Gemini API is not configured on this server. Please set GEMINI_API_KEY in server/.env.',
      )
    }

    const systemPrompt = buildEvaluationSystemPrompt()
    const userPrompt = buildEvaluationUserPrompt(request, rubric)

    // Helper for bounded execution
    const callGemini = async (promptContent: string): Promise<string> => {
      const response = await this.aiClient!.models.generateContent({
        model: this.model,
        contents: promptContent,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          responseSchema: GEMINI_RESPONSE_SCHEMA,
          temperature: 0.15, // Low temperature for deterministic academic assessment
        },
      })
      const text = response.text
      if (!text) throw new Error('Gemini API returned an empty response.')
      return text
    }

    let rawText = await callGemini(userPrompt)
    let parsedOutput: GeminiEvaluationJsonOutput

    try {
      const json = JSON.parse(rawText)
      const validated = geminiEvaluationOutputZodSchema.safeParse(json)
      if (!validated.success) {
        // Attempt at most 1 bounded repair
        const repairPrompt = `${userPrompt}\n\nCRITICAL FIX: Your previous response did not match the strict schema. Please re-output complete valid JSON containing all criteria strictly matching the rubric IDs.`
        rawText = await callGemini(repairPrompt)
        const repairedJson = JSON.parse(rawText)
        parsedOutput = geminiEvaluationOutputZodSchema.parse(repairedJson)
      } else {
        parsedOutput = validated.data
      }
    } catch (parseErr) {
      throw new Error(`Failed to validate structured evaluation response from Gemini: ${parseErr instanceof Error ? parseErr.message : 'Invalid schema'}`)
    }

    // 2. Semantic Evaluability Check from Gemini
    if (parsedOutput.evaluationStatus !== 'evaluated') {
      const processingTimeMs = Math.round(performance.now() - startTime)
      return {
        id: `eval_gemini_noneval_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        sessionId: request.sessionId,
        mode: 'deep_ai',
        evaluationStatus: parsedOutput.evaluationStatus,
        isEvaluable: false,
        evaluabilityReason: parsedOutput.evaluabilityReason || parsedOutput.summary,
        evaluatedAt: Date.now(),
        evaluatorVersion: 'gemini-v2.2.0',
        providerType: 'live_api',
        providerLabel: `Google Gemini (${this.model})`,
        modelIdentifier: this.model,
        rubricVersion: rubric.version,
        promptVersion: PROMPT_VERSION,
        overallScoreOutOfTen: null,
        overallSummary: parsedOutput.summary || parsedOutput.evaluabilityReason || 'Content could not be evaluated.',
        criteria: [],
        corrections: [],
        practicePlan: [],
        limitations: [
          'AI evaluation identified that the submission does not contain meaningful academic language.',
        ],
        disclaimer: 'Practice evaluation only. Does not represent official exam scoring.',
        processingTimeMs,
      }
    }

    // 3. Server-side deterministic weighted score calculation (Task 4 & 5)
    // Compute total score based strictly on rubric weights; never use hardcoded 70 default
    let totalWeightedScore = 0
    const processedCriteria: ServerCriterionResult[] = []

    for (const rubricItem of rubric.criteria) {
      // Robust matching: exact identifier match, or case-insensitive / normalized title match
      const targetId = rubricItem.criterion.toLowerCase().replace(/[^a-z0-9]/g, '')
      const targetTitle = rubricItem.title.toLowerCase().replace(/[^a-z0-9]/g, '')

      const match = parsedOutput.criteria.find((c) => {
        const cId = c.criterion.toLowerCase().replace(/[^a-z0-9]/g, '')
        return cId === targetId || cId === targetTitle
      })

      if (!match) {
        throw new Error(
          `Gemini evaluation response was missing required rubric dimension: "${rubricItem.criterion}". No arbitrary fallback scores permitted.`,
        )
      }

      const rawScore = Math.max(0, Math.min(100, Math.round(match.score)))
      const scoreOutOfTen = Math.round((rawScore / 10) * 10) / 10
      totalWeightedScore += rawScore * (rubricItem.weightPercentage / 100)

      // Verify and filter evidence excerpts against the submitted essay text
      const verifiedExcerpts = (match.evidenceExcerpts || []).filter((ex) =>
        ex && request.essayText.toLowerCase().includes(ex.toLowerCase().trim()),
      )

      processedCriteria.push({
        criterion: rubricItem.criterion,
        title: rubricItem.title,
        scoreOutOfTen,
        scorePercentage: rawScore,
        weightPercentage: rubricItem.weightPercentage,
        tier: tierFromPercentage(rawScore),
        explanation: match.explanation || rubricItem.description,
        strengths: match.strengths || [],
        actionableImprovements: match.actionableImprovements || [],
        examplesFound: verifiedExcerpts.length > 0 ? verifiedExcerpts : undefined,
      })
    }

    const overallScoreOutOfTen = Math.round((totalWeightedScore / 10) * 10) / 10

    // 4. Verify corrections: only keep corrections whose originalExcerpt is a verbatim substring of essayText
    const verifiedCorrections: ServerCorrectionResult[] = (parsedOutput.corrections || [])
      .filter((c) => c.originalExcerpt && request.essayText.includes(c.originalExcerpt))
      .map((c) => {
        const startIndex = request.essayText.indexOf(c.originalExcerpt)
        return {
          originalExcerpt: c.originalExcerpt,
          suggestedCorrection: c.suggestedCorrection,
          explanation: c.explanation,
          category: c.category,
          severity: c.severity,
          startIndex: startIndex !== -1 ? startIndex : undefined,
          endIndex: startIndex !== -1 ? startIndex + c.originalExcerpt.length : undefined,
        }
      })

    const processingTimeMs = Math.round(performance.now() - startTime)

    return {
      id: `eval_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      sessionId: request.sessionId,
      mode: 'deep_ai',
      evaluationStatus: 'evaluated',
      isEvaluable: true,
      evaluatedAt: Date.now(),
      evaluatorVersion: 'gemini-v2.2.0',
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
