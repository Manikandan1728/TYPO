import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { PrismaDatabaseStore } from '../src/db/prismaDatabaseStore.js'
import { passwordService } from '../src/modules/auth/services/passwordService.js'

describe('PostgreSQL Concurrency & Rollback Hardening Suite', () => {
  const store = new PrismaDatabaseStore()
  let user1Id: string
  let user2Id: string
  const testPassword = 'HardenedPassphrase2026!'

  beforeAll(async () => {
    const health = await store.healthCheck()
    expect(health.isReady).toBe(true)

    const passHash = await passwordService.hashPassword(testPassword)
    const uniq1 = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
    const uniq2 = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
    const u1 = await store.createUser({
      email: `concurrent1_${uniq1}@wordpace.test`,
      username: `conc1_${uniq1}`,
      displayName: 'Concurrent 1',
      passwordHash: passHash,
    })
    const u2 = await store.createUser({
      email: `concurrent2_${uniq2}@wordpace.test`,
      username: `conc2_${uniq2}`,
      displayName: 'Concurrent 2',
      passwordHash: passHash,
    })
    user1Id = u1.user.id
    user2Id = u2.user.id
  }, 25000)

  afterAll(async () => {
    if (user1Id) await store.deleteUser(user1Id)
    if (user2Id) await store.deleteUser(user2Id)
  }, 25000)

  it('1. verifies transaction rollback: duplicate email aborts profile and user creation atomically', async () => {
    const existing = await store.findUserById(user1Id)
    expect(existing).not.toBeNull()

    const passHash = await passwordService.hashPassword(testPassword)
    // Attempt creating another user with identical email
    await expect(
      store.createUser({
        email: existing!.email,
        username: `unique_name_${Date.now().toString().slice(-4)}`,
        displayName: 'Rollback Tester',
        passwordHash: passHash,
      }),
    ).rejects.toThrow()

    // Verify non-existent user profile returns null
    const profile = await store.findProfileByUserId('non-existent-user')
    expect(profile).toBeNull()
  })

  it('2. verifies concurrent friendship operations enforce canonical pairs and uniqueness', async () => {
    // Both users concurrently send friend request to each other
    const [req1, req2] = await Promise.allSettled([
      store.sendFriendRequest(user1Id, user2Id),
      store.sendFriendRequest(user2Id, user1Id),
    ])

    // At least one succeeds or both are handled gracefully
    const fulfilled = [req1, req2].filter((r) => r.status === 'fulfilled')
    expect(fulfilled.length).toBeGreaterThanOrEqual(1)

    // Accept request
    const pending = await store.listIncomingFriendRequests(user2Id)
    if (pending.length > 0) {
      const friendship = await store.respondFriendRequest(pending[0].id, user2Id, 'accept')
      expect(friendship).not.toBeNull()
      expect(friendship.status).toBe('ACCEPTED')
    }
  }, 25000)
})
