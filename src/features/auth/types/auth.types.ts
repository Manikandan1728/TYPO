export type ProfileVisibility = 'PUBLIC' | 'FRIENDS_ONLY' | 'PRIVATE'

export interface AuthUser {
  id: string
  email: string
  createdAt: string
}

export interface UserProfile {
  id: string
  userId: string
  username: string
  displayName: string
  avatar: string
  bio: string
  visibility: ProfileVisibility
  createdAt: string
  updatedAt: string
}

export interface UserPreferences {
  writingPreferences: Record<string, unknown>
  typingPreferences: Record<string, unknown>
  graphicsPreferences: Record<string, unknown>
  audioPreferences: Record<string, unknown>
  accessibilityPreferences: Record<string, unknown>
}

export interface AuthResponse {
  user: AuthUser
  profile: UserProfile
  preferences?: UserPreferences
}

export interface SessionInfo {
  id: string
  createdAt: string
  lastUsedAt: string
  isCurrent: boolean
}

export interface PlayerSummary {
  id: string
  userId: string
  username: string
  displayName: string
  avatar: string
  bio: string
}

export interface FriendRequestItem {
  id: string
  senderId: string
  receiverId: string
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED'
  createdAt: string
  senderProfile?: PlayerSummary | null
  receiverProfile?: PlayerSummary | null
}

export interface AuthMethodsResponse {
  hasPassword: boolean
  providers: Array<{
    id: string
    provider: string
    email: string
    createdAt: string
  }>
  canUnlink: boolean
}
