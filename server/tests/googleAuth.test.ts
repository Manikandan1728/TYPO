import { describe, it, expect, beforeEach, vi } from 'vitest'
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
      const cookies = (res.headers['set-cookie'] || []) as string[]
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
      const cookies = (regRes.headers['set-cookie'] || []) as string[]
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

  describe('Callback Deduplication, Anti-Replay & Security Enforcement', () => {
    it('deduplicates simultaneous in-flight callback submissions for the same code', async () => {
      const mockCode = 'mock_google_token_dedup@typo.app_sub_dedup_8822'

      // Simulate simultaneous duplicate requests (e.g. React StrictMode mount)
      const [res1, res2] = await Promise.all([
        request(app).post('/api/v1/auth/google/callback').send({ code: mockCode }),
        request(app).post('/api/v1/auth/google/callback').send({ code: mockCode }),
      ])

      expect(res1.status).toBe(200)
      expect(res2.status).toBe(200)
      expect(res1.body.user.id).toBe(res2.body.user.id)
      expect(res1.body.user.email).toBe('dedup@typo.app')
    })

    it('rejects authorization code replay from a subsequent request or different browser', async () => {
      const mockCode = 'mock_google_token_replay@typo.app_sub_replay_1234'

      // First redemption: succeeds
      const firstRes = await request(app)
        .post('/api/v1/auth/google/callback')
        .send({ code: mockCode })
      expect(firstRes.status).toBe(200)
      expect(firstRes.body.user.email).toBe('replay@typo.app')

      // Second redemption (replay attempt after completion): MUST be rejected
      const replayRes = await request(app)
        .post('/api/v1/auth/google/callback')
        .send({ code: mockCode })
      expect(replayRes.status).toBe(400)
      expect(replayRes.body.error).toContain('already been redeemed')
    })

    it('rejects expired or invalid OAuth states with HTTP 400', async () => {
      const invalidState = 'definitely_invalid_or_expired_state_nonce'
      const res = await request(app)
        .post('/api/v1/auth/google/callback')
        .send({
          idToken: 'mock_google_token_someuser@typo.app_sub9988',
          state: invalidState,
        })

      expect(res.status).toBe(400)
      expect(res.body.error).toContain('Invalid or expired OAuth state')
    })

    it('rejects callback when state does not match the initiating browser cookie', async () => {
      // Step 1: Generate valid state
      const urlRes = await request(app).get('/api/v1/auth/google/url')
      if (urlRes.status === 200) {
        const validState = urlRes.body.state
        const cookies = (urlRes.headers['set-cookie'] || []) as string[]
        expect(cookies).toBeDefined()

        // Step 2: Attacker tries to use validState with a forged or mismatched cookie
        const res = await request(app)
          .post('/api/v1/auth/google/callback')
          .set('Cookie', 'typo_oauth_state=forged_state_from_different_browser')
          .send({
            idToken: 'mock_google_token_csrf@typo.app_sub_csrf_1',
            state: validState,
          })

        expect(res.status).toBe(400)
        expect(res.body.error).toContain('does not match the initiating browser session')
      }
    })

    it('preserves existing password session when Google account linking fails', async () => {
      // User A creates account with Google
      const mockGoogleTokenA = 'mock_google_token_user_a@typo.app_sub_shared_google'
      const resA = await request(app)
        .post('/api/v1/auth/google/callback')
        .send({ idToken: mockGoogleTokenA })
      expect(resA.status).toBe(200)

      // User B creates account with Password
      const hash = await passwordService.hashPassword('secure-passphrase-2026')
      const { user: userB } = await db.createUser({
        email: 'user_b@typo.app',
        passwordHash: hash,
        username: 'user_b',
        displayName: 'User B',
      })
      const { token: tokenB } = await sessionService.createSession(userB.id)

      // User B attempts to link User A's already-linked Google account
      const failedLinkRes = await request(app)
        .post('/api/v1/auth/google/link')
        .set('Cookie', `typo_session=${tokenB}`)
        .send({ idToken: mockGoogleTokenA })

      expect(failedLinkRes.status).toBe(409)
      expect(failedLinkRes.body.error).toContain('already linked to another user')

      // Verify User B's password session remains completely intact and valid
      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', `typo_session=${tokenB}`)

      expect(meRes.status).toBe(200)
      expect(meRes.body.user.id).toBe(userB.id)
      expect(meRes.body.user.email).toBe('user_b@typo.app')
    })

    it('persists session after Google login and terminates session on logout', async () => {
      const mockToken = 'mock_google_token_logout_test@typo.app_sub_logout_55'
      const loginRes = await request(app)
        .post('/api/v1/auth/google/callback')
        .send({ idToken: mockToken })

      expect(loginRes.status).toBe(200)
      const cookies = (loginRes.headers['set-cookie'] || []) as string[]
      expect(cookies).toBeDefined()
      const sessionCookie = cookies.find((c) => c.includes('typo_session='))!
      expect(sessionCookie).toBeDefined()

      // Verify session works
      const meBefore = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', sessionCookie)
      expect(meBefore.status).toBe(200)

      // Logout
      const logoutRes = await request(app)
        .post('/api/v1/auth/logout')
        .set('Cookie', sessionCookie)
      expect(logoutRes.status).toBe(200)

      // Verify session is now revoked
      const meAfter = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', sessionCookie)
      expect(meAfter.status).toBe(401)
    })

    it('allows normal session polling without consuming auth brute-force limits', async () => {
      // Create user and session
      const { user } = await db.createUser({
        email: 'poll@typo.app',
        username: 'poller',
        displayName: 'Poller',
      })
      const { token } = await sessionService.createSession(user.id)

      // Multiple session check requests in rapid succession
      for (let i = 0; i < 5; i++) {
        const res = await request(app)
          .get('/api/v1/auth/me')
          .set('Cookie', `typo_session=${token}`)
        expect(res.status).toBe(200)
        expect(res.body.user.id).toBe(user.id)
      }
    })

    it('sanitizes internal Prisma/database errors so raw DB details never reach public UI', async () => {
      const spy = vi.spyOn(inMemoryDb, 'findOAuthAccount').mockRejectedValueOnce(
        Object.assign(
          new Error(
            'Invalid `prisma.oAuthAccount.findUnique()` invocation:\n\nThe table `public.OAuthAccount` does not exist in the current database.',
          ),
          { code: 'P2021', clientVersion: '6.19.3' },
        ),
      )

      try {
        const res = await request(app)
          .post('/api/v1/auth/google/callback')
          .send({ idToken: 'mock_google_token_safe_error@typo.app_sub_safe_1' })

        expect(res.status).toBe(503)
        expect(res.body.error).toBe('Authentication service is temporarily unavailable. Please try again shortly.')
        expect(res.body.error).not.toContain('prisma')
        expect(res.body.error).not.toContain('OAuthAccount')
      } finally {
        spy.mockRestore()
      }
    })
  })
})
