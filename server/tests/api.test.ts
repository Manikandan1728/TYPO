import { describe, it, expect, beforeAll } from 'vitest'
import request from 'supertest'
import { app } from '../src/app.js'
import { config } from '../src/config/env.js'

describe('Wordpace Backend API Endpoints', () => {
  beforeAll(() => {
    // Force mock provider for deterministic tests
    config.AI_PROVIDER = 'mock'
  })

  it('GET /api/v1/health returns ok status and provider details', async () => {
    const res = await request(app).get('/api/v1/health')
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('ok')
    expect(res.body.aiProvider).toBeDefined()
    expect(res.body.aiProvider.name).toBe('mock')
    expect(res.body.aiProvider.configured).toBe(true)
  })

  it('POST /api/v1/evaluations validates request and rejects missing fields', async () => {
    const res = await request(app).post('/api/v1/evaluations').send({
      sessionId: 'incomplete-session',
    })
    expect(res.status).toBe(400)
    expect(res.body.error).toContain('Invalid evaluation request')
  })

  it('POST /api/v1/evaluations executes structured evaluation with mock provider', async () => {
    const payload = {
      sessionId: 'test-session-123',
      essayText: 'Technological advancements in artificial intelligence have profoundly altered modern educational research and pedagogy.',
      topicTitle: 'Artificial Intelligence in Education',
      topicDescription: 'Analyze the impact of automated algorithms on higher education institutions.',
      category: 'analytical',
      difficulty: 'advanced',
    }

    const res = await request(app).post('/api/v1/evaluations').send(payload)
    expect(res.status).toBe(200)
    expect(res.body.sessionId).toBe(payload.sessionId)
    expect(res.body.mode).toBe('deep_ai')
    expect(res.body.overallScoreOutOfTen).toBeGreaterThan(0)
    expect(res.body.criteria.length).toBeGreaterThanOrEqual(6)
    expect(res.body.corrections).toBeDefined()
    expect(res.body.practicePlan).toBeDefined()
    expect(res.body.disclaimer).toContain('Practice evaluation only')
  })

  it('POST /api/evaluate supports backward-compatible endpoint', async () => {
    const payload = {
      sessionId: 'compat-1',
      essayContent: 'A comprehensive essay written for backward-compatible endpoint validation.',
      topicTitle: 'Higher Education',
      category: 'general',
      difficulty: 'intermediate',
    }

    const res = await request(app).post('/api/evaluate').send(payload)
    expect(res.status).toBe(200)
    expect(res.body.sessionId).toBe('compat-1')
  })

  it('POST /api/v1/topics/generate generates validated essay topic', async () => {
    const res = await request(app).post('/api/v1/topics/generate').send({
      category: 'technology',
      difficulty: 'intermediate',
    })
    expect(res.status).toBe(200)
    expect(res.body.title).toBeDefined()
    expect(res.body.description).toBeDefined()
    expect(res.body.isAiGenerated).toBe(true)
    expect(res.body.suggestedDuration).toBeGreaterThan(0)
  })
})
