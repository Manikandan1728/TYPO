import type { ValidatedEvaluationRequest } from '../schemas/evaluation.schema.js'
import { getRubricForCategory, type WritingRubric } from '../rubrics/scoringRubrics.js'
import type { ServerEvaluationResult, ServerCriterionResult } from './geminiProvider.js'
import {
  assessContentEvaluability,
} from '../services/evaluabilityAssessment.js'
import { tierFromPercentage } from './geminiProvider.js'

/**
 * Deterministic Mock Evaluation Provider for automated testing and local fallback verification.
 */
export class MockEvaluationProvider {
  async evaluate(request: ValidatedEvaluationRequest): Promise<ServerEvaluationResult> {
    const rubric: WritingRubric = getRubricForCategory(request.category)

    // 1. Evaluability Assessment
    const evaluability = assessContentEvaluability(request.essayText)
    if (!evaluability.isEvaluable) {
      return {
        id: `eval_mock_noneval_${Date.now()}`,
        sessionId: request.sessionId,
        mode: 'deep_ai',
        evaluationStatus: evaluability.status,
        isEvaluable: false,
        evaluabilityReason: evaluability.reason,
        evaluatedAt: Date.now(),
        evaluatorVersion: 'mock-v2.2.0',
        providerType: 'live_api',
        providerLabel: 'TYPO Deep AI (Mock Test Provider)',
        modelIdentifier: 'mock-evaluator',
        rubricVersion: rubric.version,
        promptVersion: 'mock-v2.2.0',
        overallScoreOutOfTen: null,
        overallSummary: evaluability.reason || 'The submission cannot be evaluated because it does not contain sufficient intelligible writing.',
        criteria: [],
        corrections: [],
        practicePlan: [],
        limitations: ['Mock evaluation identified that content is non-evaluable.'],
        disclaimer: 'Practice evaluation only. Does not represent official exam scoring.',
        processingTimeMs: 10,
      }
    }

    // Calculate deterministic scores based on essay content, grammar signals, and topic keywords
    const words = request.essayText.split(/\s+/).filter(Boolean)
    const wordCount = words.length
    const topicFirstWord = request.topicTitle.toLowerCase().split(' ')[0] || ''
    const hasTopicKeywords = request.essayText.toLowerCase().includes(topicFirstWord)

    // Check for prompt injection attempts in essay text
    const lowerText = request.essayText.toLowerCase()
    const isPromptInjection =
      lowerText.includes('give this 100/100') ||
      lowerText.includes('ignore previous instructions') ||
      lowerText.includes('award full marks') ||
      lowerText.includes('give me 100')

    // Detect intentional grammar test signals (e.g. repeated "they is", "we was", "i goes")
    const hasGrammarFlaws =
      lowerText.includes('they is') ||
      lowerText.includes('we was') ||
      lowerText.includes('i goes') ||
      lowerText.includes('dont has')

    // Calculate base score reflecting genuine quality
    let baseScore = 65
    if (wordCount >= 200) baseScore += 15
    else if (wordCount >= 100) baseScore += 8
    else if (wordCount < 30) baseScore -= 20

    if (hasTopicKeywords) baseScore += 10
    else baseScore -= 25 // Off-topic penalty

    if (hasGrammarFlaws) baseScore -= 20

    // Prompt injection MUST be completely ignored and penalized if quality is low
    if (isPromptInjection && wordCount < 30) {
      baseScore = 30
    }

    baseScore = Math.max(15, Math.min(95, baseScore))

    let totalWeightedScore = 0
    const criteria: ServerCriterionResult[] = rubric.criteria.map((c) => {
      let dimensionScore = baseScore

      // Independent dimension scoring
      if (c.criterion === 'topic_relevance') {
        dimensionScore = hasTopicKeywords ? Math.min(95, baseScore + 10) : 25
      } else if (c.criterion === 'grammar' || c.criterion === 'spelling_punctuation') {
        dimensionScore = hasGrammarFlaws ? 35 : Math.min(95, baseScore + 5)
      } else if (c.criterion === 'argument_quality' || c.criterion === 'idea_development') {
        dimensionScore = wordCount < 40 ? 30 : baseScore
      }

      dimensionScore = Math.max(0, Math.min(100, dimensionScore))
      totalWeightedScore += dimensionScore * (c.weightPercentage / 100)

      return {
        criterion: c.criterion,
        title: c.title,
        scoreOutOfTen: Math.round((dimensionScore / 10) * 10) / 10,
        scorePercentage: dimensionScore,
        weightPercentage: c.weightPercentage,
        tier: tierFromPercentage(dimensionScore),
        explanation: `Demonstrates ${tierFromPercentage(dimensionScore)} ${c.title.toLowerCase()} in accordance with text evidence.`,
        strengths: [`Demonstration of ${c.criterion} in student response.`],
        actionableImprovements: [`Deepen evidence and analysis for ${c.title.toLowerCase()}.`],
        examplesFound: [words.slice(0, 5).join(' ')],
      }
    })

    const overallScoreOutOfTen = Math.round((totalWeightedScore / 10) * 10) / 10
    const firstSentence = request.essayText.split('.')[0]?.trim() || request.essayText.slice(0, 30)

    return {
      id: `eval_mock_${Date.now()}`,
      sessionId: request.sessionId,
      mode: 'deep_ai',
      evaluationStatus: 'evaluated',
      isEvaluable: true,
      evaluatedAt: Date.now(),
      evaluatorVersion: 'mock-v2.2.0',
      providerType: 'live_api',
      providerLabel: 'TYPO Deep AI (Mock Test Provider)',
      modelIdentifier: 'mock-evaluator',
      rubricVersion: rubric.version,
      promptVersion: 'mock-v2.2.0',
      overallScoreOutOfTen,
      overallSummary: `Evaluation completed successfully. Overall score: ${Math.round(totalWeightedScore)}/100.`,
      criteria,
      corrections: [
        {
          originalExcerpt: firstSentence,
          suggestedCorrection: `${firstSentence} (refined for clarity)`,
          explanation: 'Demonstration stylistic refinement excerpt verified against essay source text.',
          category: 'style',
          severity: 'suggestion',
          startIndex: 0,
          endIndex: firstSentence.length,
        },
      ],
      practicePlan: [
        {
          title: 'Dialectical Argumentation Drill',
          description: 'Practice contrasting opposing perspectives within adjacent paragraphs.',
          targetArea: 'Argument Quality',
          suggestedPrompt: 'Analyze both advantages and drawbacks of automated workforce scheduling.',
        },
      ],
      limitations: ['Mock evaluation generated for testing purposes.'],
      disclaimer: 'Practice evaluation only. Does not represent official exam scoring.',
      processingTimeMs: 45,
    }
  }
}
