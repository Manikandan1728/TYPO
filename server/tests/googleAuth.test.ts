import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { app } from '../src/app.js'
import { db, inMemoryDb } from '../src/db/databaseStore.js'
import { sessionService } from '../src/modules/auth/services/sessionService.js'
import { passwordService } from '../src/modules/auth/services/passwordService.js'

describe('Google OAuth & Authentication Methods (Phase 9.1)', () => {
  beforeEach(async () => {
    inMemoryDb.clear()
  })

  describe('GET /api/v1/auth/google/url', () => {
    it('returns Google auth URL with CSRF state token', async () => {
      const res = await request(app).get('/api/v1/auth/google/url')
      // If configured or test mode
      if (res.status === 200) {
        expect(res.body).toHaveProperty('url')
        expect(res.body).toHaveProperty('state')
        expect(res.body.configured).toBe(true)
        expect(res.body.url).toContain('accounts.google.com')
      } else {
        expect(res.status).toBe(503)
        expect(res.body.configured).toBe(false)
      }
    })
  })

  describe('POST /api/v1/auth/google/callback', () => {
    it('rejects callback with no code or idToken', async () => {
      const res = await request(app).post('/api/v1/auth/google/callback').send({})
      expect(res.status).toBe(400)
      expect(res.body.error).toContain('code or idToken is required')
    })

    it('successfully registers and authenticates new user with mock Google token', async () => {
      const mockToken = 'mock_google_token_newuser@typo.app_sub123456789'
      const res = await request(app)
        .post('/api/v1/auth/google/callback')
        .send({ idToken: mockToken })

      expect(res.status).toBe(200)
      expect(res.body.user).toBeDefined()
      expect(res.body.user.email).toBe('newuser@typo.app')
      expect(res.body.profile).toBeDefined()

      // Verifies cookie is set
      const cookies = res.headers['set-cookie'] as string[]
      expect(cookies).toBeDefined()
      expect(cookies.some((c) => c.includes('typo_session='))).toBe(true)

      // Check DB records
      const oauthAccount = await db.findOAuthAccount('google', 'sub123456789')
      expect(oauthAccount).not.toBeNull()
      expect(oauthAccount?.userId).toBe(res.body.user.id)
    })

    it('logs in existing user previously registered via Google', async () => {
      const mockToken = 'mock_google_token_returning@typo.app_sub99887766'

      // First call registers
      const firstRes = await request(app)
        .post('/api/v1/auth/google/callback')
        .send({ idToken: mockToken })
      expect(firstRes.status).toBe(200)
      const userId = firstRes.body.user.id

      // Second call logs in
      const secondRes = await request(app)
        .post('/api/v1/auth/google/callback')
        .send({ idToken: mockToken })
      expect(secondRes.status).toBe(200)
      expect(secondRes.body.user.id).toBe(userId)
    })

    it('rejects Google login if email exists under password account without prior link', async () => {
      // Create user with password first
      const hash = await passwordService.hashPassword('secure-passphrase-2026')
      await db.createUser({
        email: 'alex@example.com',
        passwordHash: hash,
        username: 'alex_writer',
        displayName: 'Alex Writer',
      })

      // Attempt Google sign in with same email but unlinked
      const mockToken = 'mock_google_token_alex@example.com_sub_diff_1122'
      const res = await request(app)
        .post('/api/v1/auth/google/callback')
        .send({ idToken: mockToken })

      expect(res.status).toBe(409)
      expect(res.body.requiresLink).toBe(true)
      expect(res.body.error).toContain('log in with your password first')
    })
  })

  describe('Authenticated Linking & Unlinking', () => {
    it('allows authenticated user to link Google account', async () => {
      const hash = await passwordService.hashPassword('secure-passphrase-2026')
      const { user } = await db.createUser({
        email: 'racer@typo.app',
        passwordHash: hash,
        username: 'speed_racer',
        displayName: 'Speed Racer',
      })
      const { token } = await sessionService.createSession(user.id)

      const linkRes = await request(app)
        .post('/api/v1/auth/google/link')
        .set('Cookie', `typo_session=${token}`)
        .send({ idToken: 'mock_google_token_racer.google@typo.app_sub_racer_101' })

      expect(linkRes.status).toBe(200)
      expect(linkRes.body.message).toContain('successfully linked')

      // Verify methods endpoint reflects link
      const methodsRes = await request(app)
        .get('/api/v1/auth/methods')
        .set('Cookie', `typo_session=${token}`)

      expect(methodsRes.status).toBe(200)
      expect(methodsRes.body.hasPassword).toBe(true)
      expect(methodsRes.body.providers).toHaveLength(1)
      expect(methodsRes.body.providers[0].provider).toBe('google')
      expect(methodsRes.body.canUnlink).toBe(true)
    })

    it('prevents unlinking the only auth method for a Google-only account', async () => {
      // Register Google-only account (no password)
      const mockToken = 'mock_google_token_googleonly@typo.app_subonly999'
      const regRes = await request(app)
        .post('/api/v1/auth/google/callback')
        .send({ idToken: mockToken })

      expect(regRes.status).toBe(200)
      const cookies = regRes.headers['set-cookie'] as string[]
      expect(cookies).toBeDefined()
      const typoCookie = cookies.find((c) => c.includes('typo_session=')) || cookies[0]
      const sessionToken = typoCookie.split(';')[0].split('=')[1]

      // Check methods endpoint
      const methodsRes = await request(app)
        .get('/api/v1/auth/methods')
        .set('Cookie', `typo_session=${sessionToken}`)

      expect(methodsRes.status).toBe(200)
      expect(methodsRes.body.hasPassword).toBe(false)
      expect(methodsRes.body.canUnlink).toBe(false)

      // Attempt to unlink
      const unlinkRes = await request(app)
        .post('/api/v1/auth/google/unlink')
        .set('Cookie', `typo_session=${sessionToken}`)

      expect(unlinkRes.status).toBe(400)
      expect(unlinkRes.body.error).toContain('only authentication method')
    })
  })
})
