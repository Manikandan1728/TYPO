import type { ValidatedEvaluationRequest } from '../schemas/evaluation.schema.js'
import { getRubricForCategory, type WritingRubric } from '../rubrics/scoringRubrics.js'
import type { ServerEvaluationResult } from './geminiProvider.js'

/**
 * Deterministic Mock Evaluation Provider for automated testing and local fallback verification.
 */
export class MockEvaluationProvider {
  async evaluate(request: ValidatedEvaluationRequest): Promise<ServerEvaluationResult> {
    const rubric: WritingRubric = getRubricForCategory(request.category)

    // Calculate deterministic scores based on essay content length and keyword presence
    const wordCount = request.essayText.split(/\s+/).filter(Boolean).length
    const hasTopicKeywords = request.essayText.toLowerCase().includes(request.topicTitle.toLowerCase().split(' ')[0] || '')

    const baseScore = Math.min(95, Math.max(50, wordCount > 30 ? 78 : 58) + (hasTopicKeywords ? 10 : 0))

    let totalWeightedScore = 0
    const criteria = rubric.criteria.map((c) => {
      const score = Math.max(0, Math.min(100, baseScore))
      totalWeightedScore += score * (c.weightPercentage / 100)
      return {
        criterion: c.criterion,
        title: c.title,
        scoreOutOfTen: Math.round((score / 10) * 10) / 10,
        scorePercentage: score,
        weightPercentage: c.weightPercentage,
        tier: (score >= 85 ? 'exemplary' : score >= 70 ? 'proficient' : 'developing') as 'exemplary' | 'proficient' | 'developing',
        explanation: `Demonstrates solid ${c.title.toLowerCase()} in accordance with the mock evaluation test rubric.`,
        strengths: [`Consistent demonstration of ${c.criterion} throughout the passage.`],
        actionableImprovements: [`Deepen analysis and provide concrete empirical evidence.`],
      }
    })

    const overallScoreOutOfTen = Math.round((totalWeightedScore / 10) * 10) / 10

    // Find a valid verbatim substring for test annotation verification
    const firstSentence = request.essayText.split('.')[0]?.trim() || request.essayText.slice(0, 30)

    return {
      id: `eval_mock_${Date.now()}`,
      sessionId: request.sessionId,
      mode: 'deep_ai',
      evaluatedAt: Date.now(),
      evaluatorVersion: 'mock-v2.1.0',
      providerType: 'live_api',
      providerLabel: 'Wordpace Deep AI (Mock Test Provider)',
      modelIdentifier: 'mock-evaluator',
      rubricVersion: rubric.version,
      promptVersion: 'mock-v2.1.0',
      overallScoreOutOfTen,
      overallSummary: 'Mock AI Evaluation completed successfully. The essay displays structured reasoning and sustained thematic focus.',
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
