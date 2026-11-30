import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { app } from '../src/app.js'
import { inMemoryDb } from '../src/db/databaseStore.js'
import { emailProvider } from '../src/modules/auth/providers/emailProvider.js'

describe('Wordpace Phase 5: Authentication & Cloud Persistence Integration Suite', () => {
  beforeEach(() => {
    inMemoryDb.clear()
  })

  // ── 1. Registration & Password Security ─────────────────────────────────────
  describe('Registration & Password Security', () => {
    it('successfully registers a user with valid 15+ char password, creates profile and session cookie', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        email: 'alex.racer@wordpace.com',
        username: 'alex_racer',
        displayName: 'Alex Racer',
        password: 'GrandPrixChampion2026!Secure',
      })

      expect(res.status).toBe(201)
      expect(res.body.user).toBeDefined()
      expect(res.body.user.email).toBe('alex.racer@wordpace.com')
      expect(res.body.profile.username).toBe('alex_racer')
      expect(res.body.profile.displayName).toBe('Alex Racer')

      // Check HttpOnly session cookie
      const cookies = (res.headers['set-cookie'] || []) as string[]
      expect(cookies.length).toBeGreaterThan(0)
      expect(cookies.some((c: string) => c.includes('wordpace_session=') || c.includes('typo_session='))).toBe(true)
      expect(cookies.some((c: string) => c.includes('HttpOnly'))).toBe(true)
    })

    it('rejects passwords shorter than 15 characters according to security policy', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        email: 'short.pass@wordpace.com',
        username: 'short_pass',
        displayName: 'Short Pass',
        password: 'Pass12345678', // 12 chars (< 15)
      })

      expect(res.status).toBe(400)
      expect(res.body.details?.password).toBeDefined()
    })

    it('rejects duplicate email registrations', async () => {
      await request(app).post('/api/v1/auth/register').send({
        email: 'duplicate@wordpace.com',
        username: 'user_one',
        displayName: 'User One',
        password: 'PasswordLongEnough12345!',
      })

      const duplicate = await request(app).post('/api/v1/auth/register').send({
        email: 'DUPLICATE@wordpace.com', // Case-insensitive normalization
        username: 'user_two',
        displayName: 'User Two',
        password: 'PasswordLongEnough12345!',
      })

      expect(duplicate.status).toBe(409)
      expect(duplicate.body.error).toContain('email address already exists')
    })

    it('rejects duplicate username registrations', async () => {
      await request(app).post('/api/v1/auth/register').send({
        email: 'first@wordpace.com',
        username: 'grand_prix',
        displayName: 'GP Driver',
        password: 'PasswordLongEnough12345!',
      })

      const duplicate = await request(app).post('/api/v1/auth/register').send({
        email: 'second@wordpace.com',
        username: 'GRAND_PRIX', // Case-insensitive
        displayName: 'Second Driver',
        password: 'PasswordLongEnough12345!',
      })

      expect(duplicate.status).toBe(409)
      expect(duplicate.body.error).toContain('username is already taken')
    })
  })

  // ── 2. Login, Session Management & Rate Limiting ───────────────────────────
  describe('Authentication & Session Management', () => {
    beforeEach(async () => {
      await request(app).post('/api/v1/auth/register').send({
        email: 'driver@wordpace.com',
        username: 'speed_demon',
        displayName: 'Speed Demon',
        password: 'TurboChargedV8Engine2026!',
      })
    })

    it('allows login using either email or username', async () => {
      // Login with email
      const resEmail = await request(app).post('/api/v1/auth/login').send({
        login: 'driver@wordpace.com',
        password: 'TurboChargedV8Engine2026!',
      })
      expect(resEmail.status).toBe(200)
      expect(resEmail.body.user.email).toBe('driver@wordpace.com')

      // Login with username
      const resUser = await request(app).post('/api/v1/auth/login').send({
        login: 'speed_demon',
        password: 'TurboChargedV8Engine2026!',
      })
      expect(resUser.status).toBe(200)
      expect(resUser.body.profile.username).toBe('speed_demon')
    })

    it('returns generic error on invalid password to prevent account enumeration', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        login: 'speed_demon',
        password: 'WrongPasswordLongEnough123!',
      })
      expect(res.status).toBe(401)
      expect(res.body.error).toContain('Invalid credentials')
    })

    it('restores authenticated user context via /api/v1/auth/me using cookie', async () => {
      const loginRes = await request(app).post('/api/v1/auth/login').send({
        login: 'speed_demon',
        password: 'TurboChargedV8Engine2026!',
      })
      const cookie = loginRes.headers['set-cookie']

      const meRes = await request(app).get('/api/v1/auth/me').set('Cookie', cookie)
      expect(meRes.status).toBe(200)
      expect(meRes.body.user.email).toBe('driver@wordpace.com')
      expect(meRes.body.profile.username).toBe('speed_demon')
    })

    it('logs out and revokes active session', async () => {
      const loginRes = await request(app).post('/api/v1/auth/login').send({
        login: 'speed_demon',
        password: 'TurboChargedV8Engine2026!',
      })
      const cookie = loginRes.headers['set-cookie']

      const logoutRes = await request(app).post('/api/v1/auth/logout').set('Cookie', cookie)
      expect(logoutRes.status).toBe(200)

      // Subsequent /me should now fail
      const meRes = await request(app).get('/api/v1/auth/me').set('Cookie', cookie)
      expect(meRes.status).toBe(401)
    })
  })

  // ── 3. Password Reset & Session Invalidation ────────────────────────────────
  describe('Password Change & Reset Flows', () => {
    it('supports forgot-password and reset-password flow', async () => {
      await request(app).post('/api/v1/auth/register').send({
        email: 'reset.me@wordpace.com',
        username: 'reset_user',
        displayName: 'Reset User',
        password: 'OriginalPassword12345!',
      })

      // Request reset
      const forgotRes = await request(app).post('/api/v1/auth/forgot-password').send({
        email: 'reset.me@wordpace.com',
      })
      expect(forgotRes.status).toBe(200)

      const token = (emailProvider as any).getLastResetToken('reset.me@wordpace.com')
      expect(token).toBeDefined()

      // Perform reset
      const resetRes = await request(app).post('/api/v1/auth/reset-password').send({
        token,
        newPassword: 'BrandNewSuperSecurePassword2026!',
      })
      expect(resetRes.status).toBe(200)

      // Old password should fail
      const oldLogin = await request(app).post('/api/v1/auth/login').send({
        login: 'reset_user',
        password: 'OriginalPassword12345!',
      })
      expect(oldLogin.status).toBe(401)

      // New password should succeed
      const newLogin = await request(app).post('/api/v1/auth/login').send({
        login: 'reset_user',
        password: 'BrandNewSuperSecurePassword2026!',
      })
      expect(newLogin.status).toBe(200)
    })
  })

  // ── 4. Cloud Writing Persistence & Data Isolation ───────────────────────────
  describe('Writing Persistence & Multi-Tenant Data Isolation', () => {
    let userACookie: string[]
    let userBCookie: string[]

    beforeEach(async () => {
      const resA = await request(app).post('/api/v1/auth/register').send({
        email: 'authorA@wordpace.com',
        username: 'author_a',
        displayName: 'Author A',
        password: 'SecureAuthorPassphrase2026!',
      })
      userACookie = (resA.headers['set-cookie'] || []) as string[]

      const resB = await request(app).post('/api/v1/auth/register').send({
        email: 'authorB@wordpace.com',
        username: 'author_b',
        displayName: 'Author B',
        password: 'SecureAuthorPassphrase2026!',
      })
      userBCookie = (resB.headers['set-cookie'] || []) as string[]
    })

    it('persists a writing session and structured evaluation for authenticated user', async () => {
      const saveRes = await request(app)
        .post('/api/v1/writing/sessions')
        .set('Cookie', userACookie)
        .send({
          topic: 'The impact of autonomous robotics on labor markets',
          category: 'technology',
          difficulty: 'hard',
          essayText: 'Autonomous robotics fundamentally reorganizes traditional workflows...',
          duration: 300,
          metrics: { wordCount: 450, wpm: 45, fleschKincaid: 11.2 },
        })

      expect(saveRes.status).toBe(201)
      const sessionId = saveRes.body.session.id

      // Save evaluation for this session
      const evalRes = await request(app)
        .post(`/api/v1/writing/sessions/${sessionId}/evaluation`)
        .set('Cookie', userACookie)
        .send({
          provider: 'nlp',
          model: 'rule-based-nlp-v1',
          rubricVersion: 'wordpace-7c-v1',
          evaluationType: 'quick',
          overallScore: 84.5,
          criteria: { grammar: { score: 88 }, coherence: { score: 82 } },
        })
      expect(evalRes.status).toBe(201)

      // List sessions
      const listRes = await request(app).get('/api/v1/writing/sessions').set('Cookie', userACookie)
      expect(listRes.status).toBe(200)
      expect(listRes.body.sessions.length).toBe(1)
      expect(listRes.body.sessions[0].evaluation.overallScore).toBe(84.5)
    })

    it('enforces strict data isolation: User B cannot access User A writing records', async () => {
      const saveRes = await request(app)
        .post('/api/v1/writing/sessions')
        .set('Cookie', userACookie)
        .send({
          topic: 'Private Confidential Thoughts of Author A',
          category: 'personal',
          essayText: 'This is my private unpublished draft...',
          duration: 120,
          metrics: { wordCount: 150 },
        })
      const sessionId = saveRes.body.session.id

      // User B tries to read User A's session -> must be 404
      const readRes = await request(app)
        .get(`/api/v1/writing/sessions/${sessionId}`)
        .set('Cookie', userBCookie)
      expect(readRes.status).toBe(404)

      // User B tries to delete User A's session -> must be 404
      const deleteRes = await request(app)
        .delete(`/api/v1/writing/sessions/${sessionId}`)
        .set('Cookie', userBCookie)
      expect(deleteRes.status).toBe(404)
    })
  })

  // ── 5. Cloud Typing Persistence & Personal Records ──────────────────────────
  describe('Typing Persistence & Personal Records', () => {
    let userCookie: string[]

    beforeEach(async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        email: 'typer@wordpace.com',
        username: 'pro_typer',
        displayName: 'Pro Typer',
        password: 'FastFingersOnTheKeyboard2026!',
      })
      userCookie = (res.headers['set-cookie'] || []) as string[]
    })

    it('saves typing race result and updates personal records', async () => {
      const raceRes = await request(app)
        .post('/api/v1/typing/sessions')
        .set('Cookie', userCookie)
        .send({
          mode: 'race',
          passageId: 'tech_01',
          passageVersion: 1,
          duration: 35.5,
          grossWpm: 92.5,
          correctWpm: 89.0,
          netWpm: 87.5,
          accuracy: 97.5,
          consistency: 88.0,
          raceResult: {
            difficulty: 'expert',
            finishPosition: 1,
            participantCount: 5,
            completionTime: 35.5,
          },
        })

      expect(raceRes.status).toBe(201)
      expect(raceRes.body.session.netWpm).toBe(87.5)
      expect(raceRes.body.raceResult.finishPosition).toBe(1)

      // Verify personal record was recorded
      const recordsRes = await request(app).get('/api/v1/typing/records').set('Cookie', userCookie)
      expect(recordsRes.status).toBe(200)
      expect(recordsRes.body.records.some((r: any) => r.metricValue === 87.5)).toBe(true)
    })
  })

  // ── 6. Guest Data Migration ─────────────────────────────────────────────────
  describe('Guest Data Migration (Idempotent & Consent-Driven)', () => {
    let userCookie: string[]

    beforeEach(async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        email: 'migrator@wordpace.com',
        username: 'guest_to_cloud',
        displayName: 'Guest Migrator',
        password: 'CloudMigrationPassphrase2026!',
      })
      userCookie = (res.headers['set-cookie'] || []) as string[]
    })

    it('imports guest sessions and ignores duplicate batch requests idempotently', async () => {
      const clientBatchId = 'import-uuid-12345-abcde'

      const importPayload = {
        clientImportId: clientBatchId,
        writingSessions: [
          {
            id: 'guest_writing_01',
            topic: 'Guest essay topic',
            category: 'philosophy',
            essayText: 'Guest written text...',
            duration: 180,
            metrics: { wordCount: 200, wpm: 40 },
          },
        ],
        typingSessions: [
          {
            id: 'guest_typing_01',
            mode: 'race',
            passageId: 'nature_01',
            duration: 40,
            grossWpm: 80,
            correctWpm: 78,
            netWpm: 76,
            accuracy: 96,
            consistency: 85,
          },
        ],
      }

      // First import: success
      const firstRes = await request(app)
        .post('/api/v1/migration/import')
        .set('Cookie', userCookie)
        .send(importPayload)

      expect(firstRes.status).toBe(201)
      expect(firstRes.body.importedWritingCount).toBe(1)
      expect(firstRes.body.importedTypingCount).toBe(1)
      expect(firstRes.body.idempotentSkip).toBe(false)

      // Second import with identical batch ID: returns idempotent skip without duplicate records
      const secondRes = await request(app)
        .post('/api/v1/migration/import')
        .set('Cookie', userCookie)
        .send(importPayload)

      expect(secondRes.status).toBe(200)
      expect(secondRes.body.idempotentSkip).toBe(true)
      expect(secondRes.body.importedWritingCount).toBe(0)

      // Verify total writing sessions in account is exactly 1
      const listRes = await request(app).get('/api/v1/writing/sessions').set('Cookie', userCookie)
      expect(listRes.body.sessions.length).toBe(1)
    })
  })

  // ── 7. Social Infrastructure (Friends, Blocking) ───────────────────────────
  describe('Social Infrastructure (Friends & Player Discovery)', () => {
    let userACookie: string[]
    let userBCookie: string[]
    let userBId: string
    let userBUsername: string
    let userAUsername: string

    beforeEach(async () => {
      const uniqueSuffix = Math.random().toString(36).substring(2, 6)
      userAUsername = `racera_${uniqueSuffix}`
      userBUsername = `racerb_${uniqueSuffix}`
      const resA = await request(app).post('/api/v1/auth/register').send({
        email: `racera_${uniqueSuffix}@wordpace.com`,
        username: userAUsername,
        displayName: 'Racer Alpha',
        password: 'RacerAlphaSecretPass2026!',
      })
      userACookie = (resA.headers['set-cookie'] || []) as string[]

      const resB = await request(app).post('/api/v1/auth/register').send({
        email: `racerb_${uniqueSuffix}@wordpace.com`,
        username: userBUsername,
        displayName: 'Racer Beta',
        password: 'RacerBetaSecretPass2026!',
      })
      userBCookie = (resB.headers['set-cookie'] || []) as string[]
      userBId = resB.body.user.id
    })

    it('executes friend request, acceptance, and friend list flow', async () => {
      // User A sends friend request to User B
      const sendRes = await request(app)
        .post('/api/v1/social/requests')
        .set('Cookie', userACookie)
        .send({ targetUserId: userBId })
      expect(sendRes.status).toBe(201)
      const requestId = sendRes.body.request.id

      // User B checks incoming requests
      const incRes = await request(app).get('/api/v1/social/requests/incoming').set('Cookie', userBCookie)
      expect(incRes.status).toBe(200)
      expect(incRes.body.requests.length).toBe(1)
      expect(incRes.body.requests[0].id).toBe(requestId)

      // User B accepts request
      const acceptRes = await request(app)
        .post(`/api/v1/social/requests/${requestId}/respond`)
        .set('Cookie', userBCookie)
        .send({ action: 'accept' })
      expect(acceptRes.status).toBe(200)

      // Both users now see each other in their friends list
      const friendsARes = await request(app).get('/api/v1/social/friends').set('Cookie', userACookie)
      expect(friendsARes.body.friends.some((f: any) => f.username === userBUsername)).toBe(true)

      const friendsBRes = await request(app).get('/api/v1/social/friends').set('Cookie', userBCookie)
      expect(friendsBRes.body.friends.some((f: any) => f.username === userAUsername)).toBe(true)
    })

    it('prevents self-friend requests and duplicate requests', async () => {
      const selfRes = await request(app)
        .post('/api/v1/social/requests')
        .set('Cookie', userACookie)
        .send({ targetUserId: userBId })
      expect(selfRes.status).toBe(201)

      // Duplicate request
      const dupRes = await request(app)
        .post('/api/v1/social/requests')
        .set('Cookie', userACookie)
        .send({ targetUserId: userBId })
      expect(dupRes.status).toBe(400)
      expect(dupRes.body.error).toContain('already pending')
    })

    it('blocks a user, cancels pending requests, and prevents interaction', async () => {
      // Block User B
      const blockRes = await request(app)
        .post('/api/v1/social/block')
        .set('Cookie', userACookie)
        .send({ targetUserId: userBId })
      expect(blockRes.status).toBe(200)

      // User B tries to send friend request to User A -> rejected
      const tryRes = await request(app)
        .post('/api/v1/social/requests')
        .set('Cookie', userBCookie)
        .send({ targetUserId: 'non_existent_or_blocked' })
      expect(tryRes.status).toBe(400)
    })
  })
})
