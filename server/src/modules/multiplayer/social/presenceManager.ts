import type {
  PresenceState,
  PresencePrivacySettings,
  UserPresenceSnapshot,
} from './social.types.js'
import { defaultPrivacySettings } from './social.types.js'

export interface UserPresenceInternal {
  userId: string
  username: string
  displayName: string
  avatar: string
  reportedActivity: PresenceState
  customActivityLabel?: string
  lastActivityAt: number
  privacy: PresencePrivacySettings
}

/**
 * Authoritative in-memory presence manager.
 * Tracks user activity across multiple connections and tabs without redundant DB queries.
 * Derived presence:
 *  - If user has 0 connected sockets -> 'offline'
 *  - If user is in an active race -> 'racing'
 *  - If user is in a room lobby -> 'in_lobby'
 *  - If reportedActivity is 'writing' and privacy permits -> 'writing'
 *  - Otherwise 'available' (or 'away' if idle > 5 mins)
 */
export class PresenceManager {
  private userPresence = new Map<string, UserPresenceInternal>()
  // Maps userId -> Set of friend userIds who should receive presence changes
  private presenceSubscribers = new Map<string, Set<string>>()

  /**
   * Registers or updates a user profile & presence.
   */
  setUserProfile(user: { id: string; username: string; displayName: string; avatar: string }): void {
    const existing = this.userPresence.get(user.id)
    if (existing) {
      existing.username = user.username
      existing.displayName = user.displayName
      existing.avatar = user.avatar
    } else {
      this.userPresence.set(user.id, {
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        avatar: user.avatar,
        reportedActivity: 'available',
        lastActivityAt: Date.now(),
        privacy: { ...defaultPrivacySettings },
      })
    }
  }

  updatePrivacy(userId: string, privacy: Partial<PresencePrivacySettings>): void {
    const p = this.userPresence.get(userId)
    if (p) {
      p.privacy = { ...p.privacy, ...privacy }
    }
  }

  getPrivacy(userId: string): PresencePrivacySettings {
    return this.userPresence.get(userId)?.privacy || { ...defaultPrivacySettings }
  }

  setReportedActivity(userId: string, state: PresenceState, customLabel?: string): void {
    const p = this.userPresence.get(userId)
    if (p) {
      p.reportedActivity = state
      p.customActivityLabel = customLabel
      p.lastActivityAt = Date.now()
    }
  }

  touchUser(userId: string): void {
    const p = this.userPresence.get(userId)
    if (p) {
      p.lastActivityAt = Date.now()
    }
  }

  /**
   * Resolves effective presence state based on actual socket connections, room/race state, and inactivity.
   */
  getEffectivePresence(
    userId: string,
    isConnected: boolean,
    inRoomState?: 'lobby' | 'racing' | null,
    now: number = Date.now(),
  ): UserPresenceSnapshot | null {
    const p = this.userPresence.get(userId)
    if (!p) return null

    if (!isConnected) {
      return {
        userId: p.userId,
        username: p.username,
        displayName: p.displayName,
        avatar: p.avatar,
        state: 'offline',
        lastSeenAt: p.lastActivityAt,
      }
    }

    // Check privacy: if shareOnlineStatus is false or doNotDisturb is on, mask as offline / DND
    if (!p.privacy.shareOnlineStatus) {
      return {
        userId: p.userId,
        username: p.username,
        displayName: p.displayName,
        avatar: p.avatar,
        state: 'offline',
        lastSeenAt: p.lastActivityAt,
      }
    }

    let state: PresenceState = 'available'
    let activityLabel: string | undefined

    if (inRoomState === 'racing') {
      state = 'racing'
      activityLabel = 'In a Grand Prix Race'
    } else if (inRoomState === 'lobby') {
      state = 'in_lobby'
      activityLabel = 'In Lobby'
    } else if (p.reportedActivity === 'writing') {
      if (p.privacy.shareCurrentActivity) {
        state = 'writing'
        activityLabel = 'Writing Studio' // Generic label: NEVER expose essay title/content
      } else {
        state = 'available'
      }
    } else if (now - p.lastActivityAt > 5 * 60 * 1000) {
      // Inactivity > 5 mins -> away
      state = 'away'
      activityLabel = 'Away'
    }

    return {
      userId: p.userId,
      username: p.username,
      displayName: p.displayName,
      avatar: p.avatar,
      state,
      activityLabel: p.privacy.shareCurrentActivity ? activityLabel : undefined,
      lastSeenAt: p.lastActivityAt,
    }
  }

  cleanupUser(userId: string): void {
    this.userPresence.delete(userId)
    this.presenceSubscribers.delete(userId)
  }
}

export const presenceManager = new PresenceManager()
