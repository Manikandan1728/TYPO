import { describe, it, expect } from 'vitest'
import { analyzeEssayText, evaluateEssayLocally, calculateExamBand } from '../src/features/writing/engine/nlpEngine'
import type { EvaluationRequest } from '../src/features/writing/types/aiEvaluation.types'

describe('NLP Evaluation Engine', () => {
  const sampleRequest: EvaluationRequest = {
    sessionId: 'test-session-1',
    topicTitle: 'The Impact of Artificial Intelligence on Higher Education',
    topicDescription: 'Discuss how generative artificial intelligence models are transforming university education, academic research, and pedagogical evaluation.',
    category: 'analytical',
    difficulty: 'advanced',
    essayContent: `Artificial intelligence is rapidly transforming contemporary higher education. In recent years, universities across the world have observed unprecedented shifts in pedagogy, student learning, and academic research.

Furthermore, these technological advancements present profound opportunities alongside substantial challenges. For example, generative algorithms can augment classroom instruction by providing personalized tutoring. Consequently, students develop deeper conceptual understanding at an accelerated pace.

However, academic integrity remains a paramount concern. When students utilize automated writing systems indiscriminately, critical thinking skills can deteriorate. In contrast, educational institutions that incorporate ethical guidelines and structured curricula succeed in fostering responsible digital literacy.

In conclusion, artificial intelligence should be integrated thoughtfully rather than prohibited. Ultimately, universities must embrace innovative paradigms while preserving rigorous scholarship.`,
    targetWordCount: 150,
    totalElapsedSeconds: 600,
    activeWritingSeconds: 520,
  }

  it('analyzes text tokens, academic vocabulary, transitions, and readability', () => {
    const analysis = analyzeEssayText(
      sampleRequest.essayContent,
      sampleRequest.topicTitle,
      sampleRequest.topicDescription,
    )

    expect(analysis.words.length).toBeGreaterThan(100)
    expect(analysis.paragraphs.length).toBe(4)
    expect(analysis.sentences.length).toBeGreaterThan(5)
    expect(analysis.lexicalMetrics.typeTokenRatio).toBeGreaterThan(0.4)
    expect(analysis.academicWordsFound.length).toBeGreaterThan(5)
    expect(analysis.lexicalMetrics.transitionWordCount).toBeGreaterThan(3)
    expect(analysis.keywordOverlapScore).toBeGreaterThan(0.3)
  })

  it('evaluates essay thoroughly across all 7 criteria', () => {
    const result = evaluateEssayLocally(sampleRequest)

    expect(result.sessionId).toBe(sampleRequest.sessionId)
    expect(result.providerType).toBe('local_nlp')
    expect(result.overallScoreOutOfTen).toBeGreaterThanOrEqual(7.5)
    expect(result.criteria).toHaveLength(7)

    const criteriaNames = result.criteria.map((c) => c.criterion)
    expect(criteriaNames).toContain('relevance')
    expect(criteriaNames).toContain('task_fulfilment')
    expect(criteriaNames).toContain('grammar')
    expect(criteriaNames).toContain('vocabulary')
    expect(criteriaNames).toContain('coherence')
    expect(criteriaNames).toContain('organization')
    expect(criteriaNames).toContain('argument')

    for (const c of result.criteria) {
      expect(c.scoreOutOfTen).toBeGreaterThanOrEqual(1)
      expect(c.scoreOutOfTen).toBeLessThanOrEqual(10)
      expect(c.strengths.length).toBeGreaterThanOrEqual(1)
      expect(c.explanation.length).toBeGreaterThan(10)
    }
  })

  it('assigns practice descriptor when category is exam', () => {
    const examRequest: EvaluationRequest = {
      ...sampleRequest,
      category: 'exam',
    }

    const result = evaluateEssayLocally(examRequest)
    expect(result.overallBandScore).toBeDefined()
    expect(result.overallBandScore).toContain('Practice Proficiency')
  })

  it('calculates practice descriptors accurately across tiers', () => {
    expect(calculateExamBand(9.0)).toBe('Advanced Practice Proficiency')
    expect(calculateExamBand(7.5)).toBe('Competent Practice Proficiency')
    expect(calculateExamBand(5.5)).toBe('Developing Practice Level')
    expect(calculateExamBand(3.5)).toBe('Foundational Practice Level')
  })

  it('detects off-topic or sparse essays with constructive feedback', () => {
    const sparseRequest: EvaluationRequest = {
      sessionId: 'sparse-1',
      topicTitle: 'Climate Change and Renewable Energy',
      topicDescription: 'Analyze global policy shift towards wind and solar power.',
      category: 'general',
      difficulty: 'beginner',
      essayContent: 'I like pizza. Pizza is my favourite food because cheese is good.',
      targetWordCount: 150,
      totalElapsedSeconds: 60,
      activeWritingSeconds: 40,
    }

    const result = evaluateEssayLocally(sparseRequest)
    expect(result.overallScoreOutOfTen).toBeLessThan(6.0)

    const relCriterion = result.criteria.find((c) => c.criterion === 'relevance')
    expect(relCriterion?.tier).toBe('needs_work')
    expect(relCriterion?.actionableImprovements.length).toBeGreaterThan(0)
  })
})
