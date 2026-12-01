import { describe, it, expect, beforeAll } from 'vitest'
import { PrismaDatabaseStore } from '../src/db/prismaDatabaseStore.js'
import { passwordService } from '../src/modules/auth/services/passwordService.js'

describe('Real PostgreSQL Integration & Verification Suite', () => {
  const prismaStore = new PrismaDatabaseStore()
  let isDbReady = false
  let testUserId = ''
  let testUserEmail = ''
  let testUsername = ''
  let testPasswordHash = ''
  const testPassword = 'SuperSecurePassphrase2026!'

  beforeAll(async () => {
    const health = await prismaStore.healthCheck()
    isDbReady = health.isReady
    expect(isDbReady).toBe(true)
    console.log('[Neon PostgreSQL Connection Probe]:', {
      mode: health.mode,
      ready: health.isReady,
      latencyMs: health.latencyMs,
    })
  }, 20000)

  it('1. verifies live Neon PostgreSQL connectivity and measures query latency', async () => {
    const health = await prismaStore.healthCheck()
    expect(health.mode).toBe('postgresql')
    expect(health.isReady).toBe(true)
    expect(health.latencyMs).toBeGreaterThan(0)
    expect(health.error).toBeUndefined()
  }, 20000)

  it('2. registers a new user with Argon2id password hash and profile in a transaction', async () => {
    testUserEmail = `neon_racer_${Date.now()}@wordpace.test`
    testUsername = `racer_${Date.now()}`
    testPasswordHash = await passwordService.hashPassword(testPassword)

    const { user, profile } = await prismaStore.createUser({
      email: testUserEmail,
      passwordHash: testPasswordHash,
      username: testUsername,
      displayName: 'Neon Pro Racer',
    })

    expect(user.id).toBeDefined()
    testUserId = user.id
    expect(user.email).toBe(testUserEmail.toLowerCase())
    expect(profile.username).toBe(testUsername.toLowerCase())
    expect(profile.displayName).toBe('Neon Pro Racer')

    // Verify preferences were provisioned
    const prefs = await prismaStore.getPreferences(user.id)
    expect(prefs).not.toBeNull()
  }, 20000)

  it('3. enforces uniqueness constraints for duplicate email and username', async () => {
    // Duplicate email
    await expect(
      prismaStore.createUser({
        email: testUserEmail,
        passwordHash: testPasswordHash,
        username: `diff_${Date.now()}`,
        displayName: 'Duplicate Email User',
      }),
    ).rejects.toThrow(/already exists/i)

    // Duplicate username
    await expect(
      prismaStore.createUser({
        email: `diff_${Date.now()}@wordpace.test`,
        passwordHash: testPasswordHash,
        username: testUsername,
        displayName: 'Duplicate Username User',
      }),
    ).rejects.toThrow(/already taken/i)
  }, 20000)

  it('4. verifies password authentication against stored Argon2id hash', async () => {
    const user = await prismaStore.findUserByEmail(testUserEmail)
    expect(user).not.toBeNull()
    const valid = await passwordService.verifyPassword(testPassword, user!.passwordHash!)
    expect(valid).toBe(true)

    const invalid = await passwordService.verifyPassword('WrongPassword123!', user!.passwordHash!)
    expect(invalid).toBe(false)
  }, 20000)

  it('5. manages cryptographic session tokens, persistence and revocation', async () => {
    const tokenHash = 'sha256_hash_' + Date.now()
    const expiresAt = new Date(Date.now() + 14 * 86400 * 1000)

    const session = await prismaStore.createSession(testUserId, tokenHash, expiresAt)
    expect(session.id).toBeDefined()
    expect(session.userId).toBe(testUserId)

    // Find active session
    const found = await prismaStore.findSessionByTokenHash(tokenHash)
    expect(found).not.toBeNull()
    expect(found!.user.id).toBe(testUserId)

    // Revoke session
    const revoked = await prismaStore.revokeSession(session.id, testUserId)
    expect(revoked).toBe(true)

    // Revoked session cannot be resolved
    const revokedCheck = await prismaStore.findSessionByTokenHash(tokenHash)
    expect(revokedCheck).toBeNull()
  }, 20000)

  it('6. persists writing sessions and AI evaluations with foreign key relations', async () => {
    const writingSession = await prismaStore.saveWritingSession(testUserId, {
      topic: 'Distributed Systems & Serverless Persistence',
      category: 'Technology',
      difficulty: 'advanced',
      essayText: 'A detailed exploration of cloud-native database branching and relational consistency.',
      duration: 600,
      metrics: { wordCount: 85, readabilityScore: 78.4 },
    })
    expect(writingSession.id).toBeDefined()

    const evaluation = await prismaStore.saveEvaluation(writingSession.id, {
      provider: 'google-gemini',
      model: 'gemini-2.5-flash',
      rubricVersion: '2.0.0',
      evaluationType: 'deep_ai',
      overallScore: 8.8,
      criteria: { coherence: 9.0, lexicalDiversity: 8.5 },
      annotations: [],
    })
    expect(evaluation.overallScore).toBe(8.8)

    // Retrieve writing session with joined evaluation
    const fetched = await prismaStore.getWritingSessionById(writingSession.id, testUserId)
    expect(fetched).not.toBeNull()
    expect(fetched!.evaluation).not.toBeNull()
    expect(fetched!.evaluation!.overallScore).toBe(8.8)
  }, 20000)

  it('7. persists typing race results and updates personal records', async () => {
    const typingResult = await prismaStore.saveTypingSession(testUserId, {
      mode: 'race',
      passageId: 'passage_gt_monaco',
      duration: 52.4,
      grossWpm: 96.5,
      correctWpm: 94.0,
      netWpm: 94.0,
      accuracy: 98.5,
      consistency: 92.4,
      raceResult: {
        difficulty: 'expert',
        finishPosition: 1,
        participantCount: 5,
        completionTime: 51.8,
      },
    })
    expect(typingResult.session.id).toBeDefined()
    expect(typingResult.raceResult).toBeDefined()
    expect(typingResult.raceResult!.finishPosition).toBe(1)
    expect(typingResult.raceResult!.verificationStatus).toBe('unverified_client')

    // Personal record check
    const prs = await prismaStore.getPersonalRecords(testUserId)
    expect(prs.length).toBeGreaterThan(0)
    const netWpmRecord = prs.find((p) => p.metricType === 'netWpm')
    expect(netWpmRecord?.metricValue).toBe(94.0)
  }, 20000)

  it('8. handles guest migration idempotency via client import keys', async () => {
    const importId = `neon_batch_${Date.now()}`
    const alreadyImportedBefore = await prismaStore.hasBatchBeenImported(testUserId, importId)
    expect(alreadyImportedBefore).toBe(false)

    await prismaStore.recordImportBatch(testUserId, importId, 12)
    const alreadyImportedAfter = await prismaStore.hasBatchBeenImported(testUserId, importId)
    expect(alreadyImportedAfter).toBe(true)
  }, 20000)

  it('9. verifies social infrastructure: friend requests, canonical pairs, and user blocking', async () => {
    const { user: friendUser } = await prismaStore.createUser({
      email: `peer_${Date.now()}@wordpace.test`,
      passwordHash: testPasswordHash,
      username: `peer_${Date.now()}`,
      displayName: 'Peer Racer',
    })

    // Send friend request
    const req = await prismaStore.sendFriendRequest(testUserId, friendUser.id)
    expect(req.status).toBe('PENDING')

    // Accept friend request
    await prismaStore.respondFriendRequest(req.id, friendUser.id, 'accept')
    const friends = await prismaStore.listFriends(testUserId)
    expect(friends.some((f) => f.userId === friendUser.id)).toBe(true)

    // User blocking removes friendship and prevents interaction
    await prismaStore.blockUser(testUserId, friendUser.id)
    const friendsAfterBlock = await prismaStore.listFriends(testUserId)
    expect(friendsAfterBlock.some((f) => f.userId === friendUser.id)).toBe(false)
    expect(await prismaStore.isBlocked(testUserId, friendUser.id)).toBe(true)
  }, 20000)

  it('10. verifies cross-user data isolation: user cannot view or delete another user records', async () => {
    const { user: stranger } = await prismaStore.createUser({
      email: `stranger_${Date.now()}@wordpace.test`,
      passwordHash: testPasswordHash,
      username: `stranger_${Date.now()}`,
      displayName: 'Stranger',
    })

    const strangerSession = await prismaStore.saveWritingSession(stranger.id, {
      topic: 'Secret Essay',
      category: 'Personal',
      essayText: 'Confidential thoughts.',
      duration: 120,
      metrics: {},
    })

    // Attempting to read stranger's session as testUserId returns null
    const crossRead = await prismaStore.getWritingSessionById(strangerSession.id, testUserId)
    expect(crossRead).toBeNull()

    // Attempting to delete stranger's session as testUserId returns false
    const crossDelete = await prismaStore.deleteWritingSession(strangerSession.id, testUserId)
    expect(crossDelete).toBe(false)
  }, 20000)

  it('11. verifies account deletion cascade and cleanup in PostgreSQL', async () => {
    await prismaStore.deleteUser(testUserId)

    // User is marked deleted
    const deletedUser = await prismaStore.findUserById(testUserId)
    expect(deletedUser).toBeNull()

    // Private sessions are cleaned up
    const sessions = await prismaStore.listUserSessions(testUserId)
    expect(sessions.length).toBe(0)
  }, 20000)

  it('12. persists Google-only users (nullable passwordHash) and OAuthAccount records in PostgreSQL', async () => {
    const suffix = Date.now()
    const googleSub = `google_pg_sub_${suffix}`
    const email = `oauth_pg_${suffix}@wordpace.test`

    const { user } = await prismaStore.createUser({
      email,
      passwordHash: null,
      username: `oauth_pg_${suffix}`,
      displayName: 'OAuth PG User',
      emailVerifiedAt: new Date(),
    })

    expect(user.passwordHash).toBeNull()

    const oauth = await prismaStore.createOAuthAccount({
      userId: user.id,
      provider: 'google',
      providerUserId: googleSub,
      email,
      avatarUrl: 'https://lh3.googleusercontent.com/test-avatar',
    })

    expect(oauth.provider).toBe('google')
    expect(oauth.providerUserId).toBe(googleSub)

    const fetched = await prismaStore.findOAuthAccount('google', googleSub)
    expect(fetched).not.toBeNull()
    expect(fetched?.userId).toBe(user.id)

    await prismaStore.deleteUser(user.id)
  }, 20000)
})
