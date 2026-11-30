import { describe, it, expect } from 'vitest'
import { PrismaDatabaseStore } from '../src/db/prismaDatabaseStore.js'
import { passwordService } from '../src/modules/auth/services/passwordService.js'

describe('Server Restart Persistence Verification (Live Neon PostgreSQL)', () => {
  const store1 = new PrismaDatabaseStore()
  const timestamp = Date.now()
  const testEmail = `restart_verify_${timestamp}@wordpace.test`
  const testUsername = `restart_${timestamp}`
  const testPassphrase = 'PassphraseRestart2026!'
  let createdUserId = ''
  let createdWritingId = ''
  let createdTypingId = ''

  it('Phase A: creates test account, writing essay and race record in PostgreSQL', async () => {
    // 1. Register User
    const passwordHash = await passwordService.hashPassword(testPassphrase)
    const { user, profile } = await store1.createUser({
      email: testEmail,
      passwordHash,
      username: testUsername,
      displayName: 'Persistence Test Pilot',
    })
    expect(user.id).toBeDefined()
    expect(profile.username).toBe(testUsername)
    createdUserId = user.id

    // 2. Save Writing Session
    const writing = await store1.saveWritingSession(createdUserId, {
      topic: 'Persistence Across Ephemeral Server Restarts',
      category: 'Database Systems',
      difficulty: 'expert',
      essayText: 'Cloud database engines maintain durability across multiple stateless application instances.',
      duration: 300,
      metrics: { wordCount: 42, wpm: 55 },
    })
    expect(writing.id).toBeDefined()
    createdWritingId = writing.id

    // 3. Save Typing Race
    const typing = await store1.saveTypingSession(createdUserId, {
      mode: 'race',
      passageId: 'passage_persisted_run',
      duration: 40.5,
      grossWpm: 88.0,
      correctWpm: 87.5,
      netWpm: 87.5,
      accuracy: 99.1,
      consistency: 94.2,
      raceResult: {
        difficulty: 'pro',
        finishPosition: 1,
        participantCount: 5,
        completionTime: 39.8,
      },
    })
    expect(typing.session.id).toBeDefined()
    createdTypingId = typing.session.id
  }, 25000)

  it('Phase B: simulates complete server shutdown and restart, verifying records persist in PostgreSQL', async () => {
    // Simulate total application restart by instantiating a completely fresh repository instance
    const store2 = new PrismaDatabaseStore()

    // 1. Re-authenticate user
    const user = await store2.findUserByEmail(testEmail)
    expect(user).not.toBeNull()
    expect(user!.id).toBe(createdUserId)

    const authenticated = await passwordService.verifyPassword(testPassphrase, user!.passwordHash!)
    expect(authenticated).toBe(true)

    // 2. Query Writing Session from fresh store instance
    const writing = await store2.getWritingSessionById(createdWritingId, createdUserId)
    expect(writing).not.toBeNull()
    expect(writing!.topic).toBe('Persistence Across Ephemeral Server Restarts')
    expect(writing!.metrics).toHaveProperty('wordCount', 42)

    // 3. Query Typing Session from fresh store instance
    const typing = await store2.getTypingSessionById(createdTypingId, createdUserId)
    expect(typing).not.toBeNull()
    expect(typing!.netWpm).toBe(87.5)
    expect(typing!.raceResult).not.toBeNull()
    expect(typing!.raceResult!.finishPosition).toBe(1)

    // 4. Cleanup
    await store2.deleteUser(createdUserId)
  }, 25000)
})
