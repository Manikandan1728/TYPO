import type {
  AuthResponse,
  UserProfile,
  UserPreferences,
  SessionInfo,
  PlayerSummary,
  FriendRequestItem,
  AuthMethodsResponse,
} from '../types/auth.types'

const API_BASE = '/api/v1'

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include', // Send and receive HttpOnly cookies
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest', // CSRF defense header
      ...options.headers,
    },
  })

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}))
    const message = errorBody.error || `HTTP error ${res.status}`
    throw new Error(message)
  }

  return res.json()
}

export const authApiClient = {
  // Auth
  async register(data: {
    email: string
    username: string
    displayName: string
    password: string
  }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  async login(login: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ login, password }),
    })
  },

  async logout(): Promise<void> {
    await request<{ message: string }>('/auth/logout', { method: 'POST' })
  },

  async getMe(): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/me')
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    })
  },

  async forgotPassword(email: string): Promise<void> {
    await request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    })
  },

  async getSessions(): Promise<{ sessions: SessionInfo[] }> {
    return request<{ sessions: SessionInfo[] }>('/auth/sessions')
  },

  async revokeSession(id: string): Promise<void> {
    await request(`/auth/sessions/${id}`, { method: 'DELETE' })
  },

  async deleteAccount(): Promise<void> {
    await request('/auth/account', { method: 'DELETE' })
  },

  // Google OAuth & Linked Auth Methods
  async getGoogleAuthUrl(): Promise<{ url: string; state: string; configured: boolean }> {
    return request<{ url: string; state: string; configured: boolean }>('/auth/google/url')
  },

  async googleCallback(data: { code?: string; idToken?: string; state?: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/google/callback', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  async linkGoogle(data: { code?: string; idToken?: string }): Promise<{ message: string; account: unknown }> {
    return request<{ message: string; account: unknown }>('/auth/google/link', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  async unlinkGoogle(): Promise<{ message: string }> {
    return request<{ message: string }>('/auth/google/unlink', {
      method: 'POST',
    })
  },

  async getAuthMethods(): Promise<AuthMethodsResponse> {
    return request<AuthMethodsResponse>('/auth/methods')
  },

  // Profile & Preferences
  async updateProfile(data: Partial<Pick<UserProfile, 'displayName' | 'avatar' | 'bio' | 'visibility'>>): Promise<{ profile: UserProfile }> {
    return request<{ profile: UserProfile }>('/profile/me', {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  },

  async updatePreferences(data: Partial<UserPreferences>): Promise<{ preferences: UserPreferences }> {
    return request<{ preferences: UserPreferences }>('/profile/preferences', {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  },

  async searchPlayers(query: string): Promise<{ players: PlayerSummary[] }> {
    return request<{ players: PlayerSummary[] }>(`/profile/search?q=${encodeURIComponent(query)}`)
  },

  // Writing Persistence
  async getWritingSessions(limit = 20, offset = 0) {
    return request<{ sessions: any[]; total: number }>(`/writing/sessions?limit=${limit}&offset=${offset}`)
  },

  // Typing Persistence
  async getTypingSessions(limit = 20, offset = 0, mode?: string) {
    const modeParam = mode ? `&mode=${encodeURIComponent(mode)}` : ''
    return request<{ sessions: any[]; total: number }>(`/typing/sessions?limit=${limit}&offset=${offset}${modeParam}`)
  },

  async getPersonalRecords() {
    return request<{ records: any[] }>('/typing/records')
  },

  // Migration
  async migrateGuestData(payload: {
    clientImportId: string
    writingSessions: any[]
    typingSessions: any[]
    preferences?: any
  }) {
    return request<{
      success: boolean
      idempotentSkip: boolean
      message: string
      importedWritingCount: number
      importedTypingCount: number
    }>('/migration/import', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  // Social
  async sendFriendRequest(targetUserId: string) {
    return request<{ request: FriendRequestItem }>('/social/requests', {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    })
  },

  async respondFriendRequest(requestId: string, action: 'accept' | 'decline') {
    return request<{ request: FriendRequestItem }>(`/social/requests/${requestId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    })
  },

  async cancelFriendRequest(requestId: string) {
    return request<{ message: string }>(`/social/requests/${requestId}`, {
      method: 'DELETE',
    })
  },

  async getIncomingFriendRequests() {
    return request<{ requests: FriendRequestItem[] }>('/social/requests/incoming')
  },

  async getOutgoingFriendRequests() {
    return request<{ requests: FriendRequestItem[] }>('/social/requests/outgoing')
  },

  async getFriends() {
    return request<{ friends: PlayerSummary[] }>('/social/friends')
  },

  async removeFriend(userId: string) {
    return request<{ message: string }>(`/social/friends/${userId}`, {
      method: 'DELETE',
    })
  },

  async blockUser(targetUserId: string) {
    return request<{ block: any; message: string }>('/social/block', {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    })
  },

  async unblockUser(userId: string) {
    return request<{ message: string }>(`/social/block/${userId}`, {
      method: 'DELETE',
    })
  },

  async getBlockedUsers() {
    return request<{ blocked: PlayerSummary[] }>('/social/blocked')
  },
}
