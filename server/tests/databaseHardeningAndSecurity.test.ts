import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import request from 'supertest'
import { app } from '../src/app.js'
import {
  db,
  inMemoryDb,
  validateDatabaseConfig,
  getDatabaseHealth,
  setTestDatabaseStore,
  type IDatabaseStore,
} from '../src/db/databaseStore.js'
import { sessionService } from '../src/modules/auth/services/sessionService.js'
import { emailProvider } from '../src/modules/auth/providers/emailProvider.js'

describe('Phase 5.1 — Database Verification & Hardening', () => {
  beforeEach(() => {
    inMemoryDb.clear()
    setTestDatabaseStore(inMemoryDb)
  })

  // ── 1. Storage Configuration & Safety ───────────────────────────────────────
  describe('Storage Configuration & Safety Gates', () => {
    const originalEnv = { ...process.env }

    afterEach(() => {
      process.env = { ...originalEnv }
    })

    it('strictly forbids in-memory database storage in production', () => {
      process.env.NODE_ENV = 'production'
      process.env.ALLOW_IN_MEMORY_DB = 'true'
      process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/wordpace'

      expect(() => validateDatabaseConfig()).toThrow(
        /In-memory database storage is strictly forbidden in production/i,
      )
    })

    it('strictly forbids STORAGE_ENGINE=memory in production', () => {
      process.env.NODE_ENV = 'production'
      process.env.STORAGE_ENGINE = 'memory'
      process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/wordpace'

      expect(() => validateDatabaseConfig()).toThrow(
        /In-memory database storage is strictly forbidden in production/i,
      )
    })

    it('requires a valid postgresql DATABASE_URL in production', () => {
      process.env.NODE_ENV = 'production'
      delete process.env.ALLOW_IN_MEMORY_DB
      delete process.env.STORAGE_ENGINE
      delete process.env.DATABASE_URL

      expect(() => validateDatabaseConfig()).toThrow(
        /DATABASE_URL must be provided with a valid postgresql:\/\/ connection string/i,
      )
    })

    it('passes validation when production is properly configured with PostgreSQL', () => {
      process.env.NODE_ENV = 'production'
      process.env.DATABASE_URL = 'postgresql://wordpace:secret@db.prod.internal:5432/wordpace'
      delete process.env.ALLOW_IN_MEMORY_DB
      delete process.env.STORAGE_ENGINE

      expect(() => validateDatabaseConfig()).not.toThrow()
    })
  })

  // ── 2. Database Readiness vs Server Health Probes ─────────────────────────
  describe('Health & Readiness Probes', () => {
    it('returns alive status from /api/v1/health/live regardless of database state', async () => {
      const res = await request(app).get('/api/v1/health/live')
      expect(res.status).toBe(200)
      expect(res.body.status).toBe('alive')
      expect(typeof res.body.uptimeSeconds).toBe('number')
    })

    it('returns detailed database readiness from /api/v1/health/ready when database is ready', async () => {
      const res = await request(app).get('/api/v1/health/ready')
      expect(res.status).toBe(200)
      expect(res.body.status).toBe('ready')
      expect(res.body.database.isReady).toBe(true)
    })

    it('returns controlled 503 Service Unavailable when database is degraded or disconnected', async () => {
      // Mock an unavailable store
      const unavailStore: Partial<IDatabaseStore> = {
        async healthCheck() {
          return { isReady: false, mode: 'postgresql', latencyMs: 15, error: 'Connection refused' }
        },
      }
      setTestDatabaseStore(unavailStore as IDatabaseStore)

      // Temporarily mark health as degraded
      const originalHealth = getDatabaseHealth()
      originalHealth.isReady = false
      originalHealth.error = 'TCP connection to PostgreSQL failed: ECONNREFUSED'

      try {
        const healthRes = await request(app).get('/api/v1/health')
        expect(healthRes.status).toBe(503)
        expect(healthRes.body.status).toBe('degraded')
        expect(healthRes.body.database.ready).toBe(false)

        const readyRes = await request(app).get('/api/v1/health/ready')
        expect(readyRes.status).toBe(503)
        expect(readyRes.body.status).toBe('not_ready')

        // API request requiring database should return 503
        const authRes = await request(app)
          .post('/api/v1/auth/login')
          .send({ login: 'test@example.com', password: 'ValidPassword123!' })
        expect(authRes.status).toBe(503)
        expect(authRes.body.code).toBe('DB_UNAVAILABLE')
      } finally {
        originalHealth.isReady = true
        delete originalHealth.error
        setTestDatabaseStore(inMemoryDb)
      }
    })
  })

  // ── 3. Security Audit Verifications ───────────────────────────────────────
  describe('Security Hardening & Protection Gates', () => {
    it('sets Cache-Control: private, no-store on sensitive account routes for account-switching isolation', async () => {
      const res = await request(app).get('/api/v1/auth/me')
      expect(res.headers['cache-control']).toContain('no-store')
      expect(res.headers['cache-control']).toContain('private')
      expect(res.headers['pragma']).toBe('no-cache')
    })

    it('supports secure session token rotation', async () => {
      // Create user
      const { user } = await db.createUser({
        email: 'rotation@wordpace.test',
        passwordHash: 'hash',
        username: 'rotation_user',
        displayName: 'Rotation User',
      })

      // Create initial session
      const { token: initialToken } = await sessionService.createSession(user.id)
      const validInitial = await sessionService.validateSessionToken(initialToken)
      expect(validInitial).not.toBeNull()

      // Rotate session token
      const rotated = await sessionService.rotateSessionToken(initialToken)
      expect(rotated).not.toBeNull()
      expect(rotated!.token).not.toBe(initialToken)

      // Old token must be revoked
      const oldCheck = await sessionService.validateSessionToken(initialToken)
      expect(oldCheck).toBeNull()

      // New token must be active
      const newCheck = await sessionService.validateSessionToken(rotated!.token)
      expect(newCheck).not.toBeNull()
      expect(newCheck!.userId).toBe(user.id)
    })

    it('forbids DevMailSinkProvider in production environment', async () => {
      const originalEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'production'
      try {
        await expect(
          emailProvider.sendPasswordResetEmail('victim@example.com', 'secret-reset-token'),
        ).rejects.toThrow(/DevMailSinkProvider is strictly prohibited in production/i)
      } finally {
        process.env.NODE_ENV = originalEnv
      }
    })

    it('rejects typing submissions with anomalous WPM exceeding human limits', async () => {
      // Create and authenticate user
      const { user } = await db.createUser({
        email: 'speedster@wordpace.test',
        passwordHash: 'hash',
        username: 'speedster',
        displayName: 'Speedster',
      })
      const { token } = await sessionService.createSession(user.id)

      // Submission with anomalous 450 WPM (exceeding human limit 350)
      const res = await request(app)
        .post('/api/v1/typing/sessions')
        .set('Cookie', [`${sessionService.SESSION_COOKIE_NAME}=${token}`])
        .send({
          mode: 'race',
          passageId: 'passage_01',
          passageVersion: 1,
          duration: 10,
          grossWpm: 450,
          correctWpm: 450,
          netWpm: 450,
          accuracy: 100,
          consistency: 99,
        })

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('Validation failed')
    })

    it('rejects typing submissions with non-positive duration', async () => {
      const { user } = await db.createUser({
        email: 'instant@wordpace.test',
        passwordHash: 'hash',
        username: 'instant',
        displayName: 'Instant',
      })
      const { token } = await sessionService.createSession(user.id)

      const res = await request(app)
        .post('/api/v1/typing/sessions')
        .set('Cookie', [`${sessionService.SESSION_COOKIE_NAME}=${token}`])
        .send({
          mode: 'race',
          passageId: 'passage_01',
          passageVersion: 1,
          duration: 0, // Invalid: duration must be > 0
          grossWpm: 80,
          correctWpm: 80,
          netWpm: 80,
          accuracy: 100,
          consistency: 95,
        })

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('Validation failed')
    })

    it('enforces resource ownership checks: user cannot delete another user writing session', async () => {
      const { user: userA } = await db.createUser({
        email: 'authorA@wordpace.test',
        passwordHash: 'hash',
        username: 'author_a',
        displayName: 'Author A',
      })
      const { user: userB } = await db.createUser({
        email: 'authorB@wordpace.test',
        passwordHash: 'hash',
        username: 'author_b',
        displayName: 'Author B',
      })

      const sessionA = await db.saveWritingSession(userA.id, {
        topic: 'Ethics of AI',
        category: 'Technology',
        essayText: 'A thoughtful reflection on technology ethics...',
        duration: 300,
        metrics: { wordCount: 45 },
      })

      const { token: tokenB } = await sessionService.createSession(userB.id)

      // User B attempts to delete User A's session
      const deleteRes = await request(app)
        .delete(`/api/v1/writing/sessions/${sessionA.id}`)
        .set('Cookie', [`${sessionService.SESSION_COOKIE_NAME}=${tokenB}`])

      expect(deleteRes.status).toBe(404)

      // Verify User A's session still exists
      const checkSession = await db.getWritingSessionById(sessionA.id, userA.id)
      expect(checkSession).not.toBeNull()
    })
  })
})
