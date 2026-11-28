import crypto from 'crypto'
import type {
  QueueEntry,
  MatchOffer,
  MatchOfferPublic,
  MatchOfferParticipant,
  MatchmakingPreferences,
} from '../social/social.types.js'
import { getPermittedSkillDelta, arePreferencesCompatible } from './matchmakingPolicy.js'
import type { IDatabaseStore } from '../../../db/databaseStore.js'

export const MATCH_OFFER_DEADLINE_MS = 15 * 1000 // 15s acceptance window
export const MIN_MATCH_PLAYERS = 2
export const TARGET_MATCH_PLAYERS = 4
export const MAX_MATCH_PLAYERS = 6

export interface InternalMatchOffer extends MatchOffer {
  timer: NodeJS.Timeout | null
}

export type MatchmakingResult<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } }

/**
 * Authoritative in-memory Matchmaking Manager.
 * Orchestrates quick casual matchmaking queue, progressive skill range expansion,
 * blocking relationships validation, 15s acceptance window, and clean recovery.
 */
export class MatchmakingManager {
  private queue = new Map<string, QueueEntry>() // userId -> QueueEntry
  private activeOffers = new Map<string, InternalMatchOffer>() // offerId -> InternalMatchOffer
  private userToOfferId = new Map<string, string>() // userId -> offerId

  constructor(private dbStore: IDatabaseStore) {}

  /**
   * Enqueues an authenticated user for casual public matchmaking.
   */
  joinQueue(
    user: { id: string; username: string; displayName: string; avatar: string },
    estimatedSkill: number,
    confidence: number,
    preferences: MatchmakingPreferences,
    primarySocketId: string,
  ): MatchmakingResult<QueueEntry> {
    if (this.queue.has(user.id)) {
      return { success: false, error: { code: 'ALREADY_QUEUED', message: 'You are already in the matchmaking queue.' } }
    }
    if (this.userToOfferId.has(user.id)) {
      return { success: false, error: { code: 'ACTIVE_OFFER_PENDING', message: 'You have an active match offer pending.' } }
    }

    const now = Date.now()
    const entry: QueueEntry = {
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      avatar: user.avatar,
      estimatedSkill,
      confidence,
      preferences,
      queuedAt: now,
      searchWindowStartAt: now,
      primarySocketId,
    }

    this.queue.set(user.id, entry)
    return { success: true, data: entry }
  }

  cancelQueue(userId: string): boolean {
    return this.queue.delete(userId)
  }

  isQueued(userId: string): boolean {
    return this.queue.has(userId)
  }

  getQueueEntry(userId: string): QueueEntry | undefined {
    return this.queue.get(userId)
  }

  getQueueCount(): number {
    return this.queue.size
  }

  /**
   * Scans queue for compatible match candidates.
   * Prioritizes older queue entries to prevent starvation.
   */
  async findMatchCandidates(now: number = Date.now()): Promise<QueueEntry[][]> {
    const entries = Array.from(this.queue.values())
    if (entries.length < MIN_MATCH_PLAYERS) return []

    // Sort by queuedAt ascending (oldest entries first)
    entries.sort((a, b) => a.queuedAt - b.queuedAt)

    const matchedGroups: QueueEntry[][] = []
    const visited = new Set<string>()

    for (let i = 0; i < entries.length; i++) {
      const leader = entries[i]
      if (visited.has(leader.userId)) continue

      const waitDuration = now - leader.searchWindowStartAt
      const allowedDelta = getPermittedSkillDelta(waitDuration)

      const group: QueueEntry[] = [leader]
      visited.add(leader.userId)

      for (let j = 0; j < entries.length; j++) {
        if (i === j) continue
        const candidate = entries[j]
        if (visited.has(candidate.userId)) continue

        // Check skill compatibility
        const skillDiff = Math.abs(leader.estimatedSkill - candidate.estimatedSkill)
        if (skillDiff > allowedDelta) continue

        // Check preferences compatibility
        if (!arePreferencesCompatible(leader.preferences, candidate.preferences)) continue

        // Check database blocking relationships
        const blockedAB = await this.dbStore.isBlocked(leader.userId, candidate.userId)
        const blockedBA = await this.dbStore.isBlocked(candidate.userId, leader.userId)
        if (blockedAB || blockedBA) continue

        // Check cross-blocking with already accumulated group members
        let conflict = false
        for (const member of group) {
          const b1 = await this.dbStore.isBlocked(member.userId, candidate.userId)
          const b2 = await this.dbStore.isBlocked(candidate.userId, member.userId)
          if (b1 || b2) {
            conflict = true
            break
          }
        }
        if (conflict) continue

        group.push(candidate)
        visited.add(candidate.userId)

        if (group.length >= TARGET_MATCH_PLAYERS) {
          break
        }
      }

      if (group.length >= MIN_MATCH_PLAYERS) {
        matchedGroups.push(group)
      } else {
        // Did not find enough players for leader; keep in queue
        visited.delete(leader.userId)
      }
    }

    return matchedGroups
  }

  /**
   * Creates a formal match offer for a compatible group.
   * Removes candidates from the active search queue and locks them into an acceptance window.
   */
  createMatchOffer(
    candidates: QueueEntry[],
    onExpired: (offerId: string, offer: MatchOffer) => void,
  ): MatchOfferPublic {
    const offerId = crypto.randomUUID()
    const now = Date.now()
    const expiresAt = now + MATCH_OFFER_DEADLINE_MS

    // Remove from queue
    for (const c of candidates) {
      this.queue.delete(c.userId)
      this.userToOfferId.set(c.userId, offerId)
    }

    const participants = new Map<string, MatchOfferParticipant>()
    for (const c of candidates) {
      participants.set(c.userId, {
        userId: c.userId,
        username: c.username,
        displayName: c.displayName,
        avatar: c.avatar,
        accepted: null,
      })
    }

    // Determine common or default passage settings
    const prefLength = candidates[0].preferences.preferredLength || 'medium'
    const settings = {
      category: 'general',
      length: prefLength,
      difficulty: 'medium' as const,
    }

    const timer = setTimeout(() => {
      const offer = this.activeOffers.get(offerId)
      if (offer) {
        onExpired(offerId, offer)
      }
    }, MATCH_OFFER_DEADLINE_MS)

    const internalOffer: InternalMatchOffer = {
      id: offerId,
      participants,
      createdAt: now,
      expiresAt,
      settings,
      timer,
    }

    this.activeOffers.set(offerId, internalOffer)
    return this.toPublicOffer(internalOffer)
  }

  getOffer(offerId: string): InternalMatchOffer | undefined {
    return this.activeOffers.get(offerId)
  }

  getOfferForUser(userId: string): InternalMatchOffer | undefined {
    const offerId = this.userToOfferId.get(userId)
    return offerId ? this.activeOffers.get(offerId) : undefined
  }

  /**
   * Responds to an active match offer.
   */
  respondToOffer(
    offerId: string,
    userId: string,
    accepted: boolean,
  ): { status: 'pending' | 'all_accepted' | 'declined'; offer: MatchOfferPublic } | null {
    const offer = this.activeOffers.get(offerId)
    if (!offer) return null

    const p = offer.participants.get(userId)
    if (!p) return null

    p.accepted = accepted

    if (!accepted) {
      // One declined -> whole offer fails
      return { status: 'declined', offer: this.toPublicOffer(offer) }
    }

    // Check if all accepted
    const allAccepted = Array.from(offer.participants.values()).every((m) => m.accepted === true)
    return {
      status: allAccepted ? 'all_accepted' : 'pending',
      offer: this.toPublicOffer(offer),
    }
  }

  /**
   * Dissolves an offer and cleans up timers and user mappings.
   * If returnEligibleToQueue is provided, re-queues those who accepted while preserving their priority.
   */
  dissolveOffer(
    offerId: string,
    returnEligibleToQueue?: Map<string, QueueEntry>,
  ): void {
    const offer = this.activeOffers.get(offerId)
    if (!offer) return

    if (offer.timer) {
      clearTimeout(offer.timer)
      offer.timer = null
    }

    for (const userId of offer.participants.keys()) {
      this.userToOfferId.delete(userId)
    }
    this.activeOffers.delete(offerId)

    if (returnEligibleToQueue) {
      for (const [userId, entry] of returnEligibleToQueue.entries()) {
        if (!this.queue.has(userId)) {
          this.queue.set(userId, entry)
        }
      }
    }
  }

  toPublicOffer(offer: InternalMatchOffer): MatchOfferPublic {
    return {
      id: offer.id,
      participantCount: offer.participants.size,
      participants: Array.from(offer.participants.values()),
      expiresAt: offer.expiresAt,
      serverTime: Date.now(),
      settings: offer.settings,
    }
  }
}
