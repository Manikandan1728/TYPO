// ── Presence Types ──────────────────────────────────────────────────────────
export const PRESENCE_STATES = [
  'available',
  'in_lobby',
  'racing',
  'writing',
  'away',
  'offline',
] as const

export type PresenceState = (typeof PRESENCE_STATES)[number]

export interface PresencePrivacySettings {
  shareOnlineStatus: boolean
  allowRaceInvitations: boolean
  shareCurrentActivity: boolean
  doNotDisturb: boolean
}

export const defaultPrivacySettings: PresencePrivacySettings = {
  shareOnlineStatus: true,
  allowRaceInvitations: true,
  shareCurrentActivity: true,
  doNotDisturb: false,
}

export interface UserPresenceSnapshot {
  userId: string
  username: string
  displayName: string
  avatar: string
  state: PresenceState
  activityLabel?: string // Sanitized generic activity, never exposes private essay topics or room codes
  lastSeenAt: number
}

// ── Race Invitation Types ───────────────────────────────────────────────────
export const INVITATION_STATES = [
  'pending',
  'accepted',
  'declined',
  'expired',
  'cancelled',
  'invalidated',
] as const

export type InvitationState = (typeof INVITATION_STATES)[number]

export interface RaceInvitationSummary {
  id: string
  senderId: string
  senderUsername: string
  senderDisplayName: string
  senderAvatar: string
  recipientId: string
  recipientUsername: string
  roomId: string
  roomCode: string
  roomName: string
  state: InvitationState
  createdAt: number
  expiresAt: number
}

// ── In-App Notification Types ───────────────────────────────────────────────
export const NOTIFICATION_TYPES = [
  'invitation_received',
  'invitation_accepted',
  'invitation_declined',
  'invitation_expired',
  'friend_request_received',
  'friend_request_accepted',
  'match_found',
  'match_cancelled',
  'system_alert',
] as const

export type NotificationType = (typeof NOTIFICATION_TYPES)[number]

export interface AppNotification {
  id: string
  userId: string
  type: NotificationType
  title: string
  message: string
  metadata?: Record<string, unknown>
  read: boolean
  createdAt: number
}

// ── Matchmaking Types ───────────────────────────────────────────────────────
export const MATCHMAKING_STATES = [
  'idle',
  'queued',
  'match_found',
  'accepting',
  'matched',
  'cancelled',
  'expired',
] as const

export type MatchmakingState = (typeof MATCHMAKING_STATES)[number]

export interface MatchmakingPreferences {
  preferredLength?: 'short' | 'medium' | 'long'
  preferredCategory?: string
  broadMatching?: boolean
}

export interface QueueEntry {
  userId: string
  username: string
  displayName: string
  avatar: string
  estimatedSkill: number
  confidence: number
  preferences: MatchmakingPreferences
  queuedAt: number
  searchWindowStartAt: number
  primarySocketId: string
}

export interface MatchOfferParticipant {
  userId: string
  username: string
  displayName: string
  avatar: string
  accepted: boolean | null // null = pending, true = accepted, false = declined
}

export interface MatchOffer {
  id: string
  participants: Map<string, MatchOfferParticipant>
  createdAt: number
  expiresAt: number // Authoritative deadline (e.g. 15s)
  settings: {
    category: string
    length: 'short' | 'medium' | 'long'
    difficulty: 'easy' | 'medium' | 'hard'
  }
}

export interface MatchOfferPublic {
  id: string
  participantCount: number
  participants: { userId: string; username: string; displayName: string; avatar: string; accepted: boolean | null }[]
  expiresAt: number
  serverTime: number
  settings: {
    category: string
    length: 'short' | 'medium' | 'long'
    difficulty: 'easy' | 'medium' | 'hard'
  }
}
