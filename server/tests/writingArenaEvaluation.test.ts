import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { app } from '../src/app.js'
import {
  WRITING_ARENA_RUBRIC,
  validateRubricWeights,
  getRubricForCategory,
} from '../src/modules/evaluation/rubrics/scoringRubrics.js'

describe('AI Writing Arena Rubric & Evaluation Engine (Phase 9.1)', () => {
  describe('Rubric Weighting & Dimensions', () => {
    it('strictly satisfies 100% total weight across all criteria', () => {
      expect(validateRubricWeights(WRITING_ARENA_RUBRIC)).toBe(true)
    })

    it('contains all 8 required holistic dimensions with specified weights', () => {
      const criteriaMap = new Map(
        WRITING_ARENA_RUBRIC.criteria.map((c) => [c.criterion, c.weightPercentage]),
      )

      expect(criteriaMap.get('topic_relevance')).toBe(20)
      expect(criteriaMap.get('grammar')).toBe(15)
      expect(criteriaMap.get('coherence_organization')).toBe(15)
      expect(criteriaMap.get('argument_quality')).toBe(15)
      expect(criteriaMap.get('vocabulary')).toBe(10)
      expect(criteriaMap.get('clarity')).toBe(10)
      expect(criteriaMap.get('idea_development')).toBe(10)
      expect(criteriaMap.get('spelling_punctuation')).toBe(5)
    })

    it('returns WRITING_ARENA_RUBRIC for writing_arena, arena, ielts, toefl, gre', () => {
      expect(getRubricForCategory('writing_arena').id).toBe('rubric-writing-arena-v1')
      expect(getRubricForCategory('arena').id).toBe('rubric-writing-arena-v1')
      expect(getRubricForCategory('ielts').id).toBe('rubric-writing-arena-v1')
      expect(getRubricForCategory('toefl').id).toBe('rubric-writing-arena-v1')
      expect(getRubricForCategory('gre').id).toBe('rubric-writing-arena-v1')
      expect(getRubricForCategory('science').id).toBe('rubric-writing-arena-v1')
      expect(getRubricForCategory('business').id).toBe('rubric-writing-arena-v1')
    })
  })

  describe('Topic Generation API: POST /api/v1/topics/generate', () => {
    it('generates a structured topic prompt for writing arena categories', async () => {
      const res = await request(app)
        .post('/api/v1/topics/generate')
        .send({
          category: 'technology',
          difficulty: 'intermediate',
        })

      expect(res.status).toBe(200)
      expect(res.body.title).toBeDefined()
      expect(res.body.description).toBeDefined()
      expect(res.body.category).toBe('technology')
      expect(res.body.difficulty).toBe('intermediate')
      expect(res.body.suggestedDuration).toBeGreaterThan(0)
      expect(res.body.suggestedWordTarget).toBeGreaterThanOrEqual(100)
      expect(Array.isArray(res.body.writingGuidance)).toBe(true)
      expect(res.body.writingGuidance.length).toBeGreaterThan(0)
    })
  })

  describe('Evaluation API: POST /api/v1/evaluations', () => {
    it('evaluates writing arena essay with all 8 dimensions in mock mode', async () => {
      const res = await request(app)
        .post('/api/v1/evaluations')
        .send({
          sessionId: 'test_arena_session_123',
          essayText:
            'Autonomous algorithms are fundamentally restructuring the delivery of healthcare services. ' +
            'By diagnosing pathologies with high empirical precision, machine intelligence reduces diagnostic latencies. ' +
            'However, ethical dilemmas regarding legal liability and algorithmic opacity must be addressed through comprehensive policy frameworks.',
          topicTitle: 'Autonomous Systems and Algorithmic Accountability',
          topicDescription: 'Examine ethical liabilities in autonomous systems.',
          category: 'writing_arena',
          difficulty: 'intermediate',
        })

      expect(res.status).toBe(200)
      expect(res.body.overallScoreOutOfTen).toBeGreaterThan(0)
      expect(res.body.criteria).toHaveLength(8)

      const returnedCriteria = res.body.criteria.map((c: any) => c.criterion)
      expect(returnedCriteria).toContain('topic_relevance')
      expect(returnedCriteria).toContain('grammar')
      expect(returnedCriteria).toContain('coherence_organization')
      expect(returnedCriteria).toContain('argument_quality')
      expect(returnedCriteria).toContain('vocabulary')
      expect(returnedCriteria).toContain('clarity')
      expect(returnedCriteria).toContain('idea_development')
      expect(returnedCriteria).toContain('spelling_punctuation')
    })
  })
})
