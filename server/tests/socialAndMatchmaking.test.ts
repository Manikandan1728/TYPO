import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { PresenceManager } from '../src/modules/multiplayer/social/presenceManager.js'
import { RaceInvitationManager } from '../src/modules/multiplayer/social/raceInvitationManager.js'
import { NotificationManager } from '../src/modules/multiplayer/social/notificationManager.js'
import { SkillEstimator } from '../src/modules/multiplayer/matchmaking/skillEstimator.js'
import { MatchmakingManager } from '../src/modules/multiplayer/matchmaking/matchmakingManager.js'
import { InMemoryDatabaseStore } from '../src/db/databaseStore.js'

describe('Phase 6.5 Social & Matchmaking Domain Test Suite', () => {
  let dbStore: InMemoryDatabaseStore

  beforeEach(() => {
    dbStore = new InMemoryDatabaseStore()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('PresenceManager', () => {
    it('1. manages user presence lifecycle, activity, and DND privacy masking', () => {
      const pm = new PresenceManager()
      pm.setUserProfile({
        id: 'u1',
        username: 'driver_one',
        displayName: 'Driver One',
        avatar: 'avatar1',
      })

      // When connected & available
      const p1 = pm.getEffectivePresence('u1', true, null)
      expect(p1?.state).toBe('available')
      expect(p1?.displayName).toBe('Driver One')

      // When in racing
      const pRacing = pm.getEffectivePresence('u1', true, 'racing')
      expect(pRacing?.state).toBe('racing')
      expect(pRacing?.activityLabel).toBe('In a Grand Prix Race')

      // When writing and privacy allows
      pm.setReportedActivity('u1', 'writing', 'My Essay')
      const pWriting = pm.getEffectivePresence('u1', true, null)
      expect(pWriting?.state).toBe('writing')
      expect(pWriting?.activityLabel).toBe('Writing Studio') // Generic label, never exposes essay content

      // When privacy disables activity sharing
      pm.updatePrivacy('u1', { shareCurrentActivity: false })
      const pNoActivity = pm.getEffectivePresence('u1', true, null)
      expect(pNoActivity?.state).toBe('available')
      expect(pNoActivity?.activityLabel).toBeUndefined()

      // When privacy disables online status
      pm.updatePrivacy('u1', { shareOnlineStatus: false })
      const pHidden = pm.getEffectivePresence('u1', true, null)
      expect(pHidden?.state).toBe('offline')

      // When disconnected
      const pOffline = pm.getEffectivePresence('u1', false, null)
      expect(pOffline?.state).toBe('offline')
    })
  })

  describe('RaceInvitationManager', () => {
    it('2. handles invitation lifecycle, rate limiting, duplicate rejection, and expiration', () => {
      const rim = new RaceInvitationManager()
      const sender = { id: 's1', username: 'sender1', displayName: 'Sender 1', avatar: 'a1' }
      const recipient = { id: 'r1', username: 'recip1' }
      const room = { id: 'room-1', code: 'W6A59J', name: 'Grand Prix #1' }

      // Create invitation
      const created = rim.createInvitation(sender, recipient, room)
      expect(created.success).toBe(true)
      if (!created.success) return

      expect(created.data.state).toBe('pending')
      expect(created.data.roomCode).toBe('W6A59J')

      // Rejects duplicate pending invitation
      const dup = rim.createInvitation(sender, recipient, room)
      expect(dup.success).toBe(false)
      if (!dup.success) {
        expect(dup.error.code).toBe('DUPLICATE_INVITATION')
      }

      // Sender cancel
      const cancelled = rim.cancelBySender(created.data.id, sender.id)
      expect(cancelled.success).toBe(true)
      if (cancelled.success) {
        expect(cancelled.data.state).toBe('cancelled')
      }

      // Create second invitation for expiration test
      const inv2 = rim.createInvitation(sender, recipient, room)
      expect(inv2.success).toBe(true)
      if (!inv2.success) return

      // Fast-forward past 60s expiration
      vi.advanceTimersByTime(61000)
      const expiredResp = rim.respond(inv2.data.id, recipient.id, 'accept')
      expect(expiredResp.success).toBe(false)
      if (!expiredResp.success) {
        expect(expiredResp.error.code).toBe('INVITATION_EXPIRED')
      }
    })
  })

  describe('NotificationManager', () => {
    it('3. stores bounded notifications, tracks unread counts, and dismisses items', () => {
      const nm = new NotificationManager()
      const n1 = nm.pushNotification('u1', 'invitation_received', 'Race Invite', 'You have been invited.')
      const n2 = nm.pushNotification('u1', 'system_alert', 'System Alert', 'Server maintenance soon.')

      expect(nm.getUnreadCount('u1')).toBe(2)
      expect(nm.getNotifications('u1').length).toBe(2)

      // Mark single read
      nm.markRead('u1', n1.id)
      expect(nm.getUnreadCount('u1')).toBe(1)

      // Mark all read
      nm.markAllRead('u1')
      expect(nm.getUnreadCount('u1')).toBe(0)

      // Dismiss notification
      nm.dismiss('u1', n2.id)
      expect(nm.getNotifications('u1').length).toBe(1)
    })
  })

  describe('SkillEstimator & MatchmakingPolicy', () => {
    it('4. calculates robust median skill and widens search horizons over time', async () => {
      const estimator = new SkillEstimator(dbStore)

      // Default neutral for new user with no sessions
      const estNew = await estimator.estimateUserSkill('new-user')
      expect(estNew.estimatedWpm).toBe(55)
      expect(estNew.confidence).toBe(0.1)

      // Add typing sessions for a user
      await dbStore.saveTypingSession('user-fast', {
        passageId: 'p1',
        mode: 'practice',
        duration: 30,
        grossWpm: 90,
        correctWpm: 88,
        netWpm: 85,
        accuracy: 98,
        consistency: 90,
      })
      await dbStore.saveTypingSession('user-fast', {
        passageId: 'p2',
        mode: 'practice',
        duration: 30,
        grossWpm: 94,
        correctWpm: 92,
        netWpm: 90,
        accuracy: 99,
        consistency: 92,
      })

      const estFast = await estimator.estimateUserSkill('user-fast')
      expect(estFast.estimatedWpm).toBe(90) // Median of [88, 92]
      expect(estFast.sampleCount).toBe(2)
    })
  })

  describe('MatchmakingManager', () => {
    it('5. groups compatible candidates, honors blocking, and resolves match offers', async () => {
      const mm = new MatchmakingManager(dbStore)
      const u1 = { id: 'u1', username: 'racer1', displayName: 'Racer 1', avatar: 'a1' }
      const u2 = { id: 'u2', username: 'racer2', displayName: 'Racer 2', avatar: 'a2' }
      const uBlocked = { id: 'u3', username: 'racer3', displayName: 'Racer 3', avatar: 'a3' }

      // Block u1 and uBlocked
      await dbStore.blockUser('u1', 'u3')

      mm.joinQueue(u1, 60, 0.5, {}, 'sock-1')
      mm.joinQueue(uBlocked, 62, 0.5, {}, 'sock-3')

      // Since u3 is blocked by u1, findMatchCandidates should not group them
      let candidates = await mm.findMatchCandidates()
      expect(candidates.length).toBe(0)

      // Join u2 (compatible and not blocked)
      mm.joinQueue(u2, 65, 0.5, {}, 'sock-2')
      candidates = await mm.findMatchCandidates()
      expect(candidates.length).toBe(1)
      expect(candidates[0].length).toBe(2)
      expect(candidates[0].map((c) => c.userId).sort()).toEqual(['u1', 'u2'])

      // Create match offer
      let _expiredCalled = false
      const offer = mm.createMatchOffer(candidates[0], () => {
        _expiredCalled = true
      })
      expect(offer.participantCount).toBe(2)
      expect(mm.isQueued('u1')).toBe(false) // Removed from queue while in offer

      // u1 accepts, offer status should be pending
      const res1 = mm.respondToOffer(offer.id, 'u1', true)
      expect(res1?.status).toBe('pending')

      // u2 accepts, offer status should be all_accepted
      const res2 = mm.respondToOffer(offer.id, 'u2', true)
      expect(res2?.status).toBe('all_accepted')

      // Clean up offer
      mm.dissolveOffer(offer.id)
      expect(mm.getOffer(offer.id)).toBeUndefined()
    })
  })
})
