import crypto from 'crypto'
import type {
  AccountStatus,
  ProfileVisibility,
  FriendRequestStatus,
} from '@prisma/client'

export interface UserRecord {
  id: string
  email: string
  passwordHash: string | null
  accountStatus: AccountStatus
  emailVerifiedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export interface OAuthAccountRecord {
  id: string
  userId: string
  provider: string
  providerUserId: string
  email: string
  avatarUrl: string | null
  createdAt: Date
  updatedAt: Date
}

export interface ProfileRecord {
  id: string
  userId: string
  username: string
  displayName: string
  avatar: string
  bio: string
  visibility: ProfileVisibility
  createdAt: Date
  updatedAt: Date
}

export interface SessionRecord {
  id: string
  userId: string
  tokenHash: string
  expiresAt: Date
  createdAt: Date
  lastUsedAt: Date
  revokedAt: Date | null
}

export interface UserPreferencesRecord {
  id: string
  userId: string
  writingPreferences: Record<string, unknown>
  typingPreferences: Record<string, unknown>
  graphicsPreferences: Record<string, unknown>
  audioPreferences: Record<string, unknown>
  accessibilityPreferences: Record<string, unknown>
  createdAt: Date
  updatedAt: Date
}

export interface WritingSessionRecord {
  id: string
  userId: string
  clientSessionId: string | null
  topic: string
  category: string
  difficulty: string
  essayText: string
  duration: number
  metrics: Record<string, unknown>
  createdAt: Date
  completedAt: Date
}

export interface EssayEvaluationRecord {
  id: string
  writingSessionId: string
  provider: string
  model: string
  rubricVersion: string
  evaluationType: string
  overallScore: number
  criteria: Record<string, unknown>
  annotations: unknown[]
  createdAt: Date
}

export interface TypingSessionRecord {
  id: string
  userId: string
  clientSessionId: string | null
  mode: string
  passageId: string
  passageVersion: number
  duration: number
  grossWpm: number
  correctWpm: number
  netWpm: number
  accuracy: number
  consistency: number
  metrics: Record<string, unknown>
  completedAt: Date
}

export interface RaceResultRecord {
  id: string
  typingSessionId: string
  raceType: string
  difficulty: string
  finishPosition: number
  participantCount: number
  completionTime: number
  verificationStatus: string
  createdAt: Date
}

export interface PersonalRecordEntity {
  id: string
  userId: string
  compatibilityKey: string
  metricType: string
  metricValue: number
  achievedAt: Date
}

export interface CharacterStatRecord {
  id: string
  userId: string
  expectedCharacter: string
  attempts: number
  errors: number
  corrections: number
}

export type MultiplayerRaceTypeEnum = 'PRIVATE_ROOM' | 'MATCHMADE'
export type RacePersistenceStatusEnum = 'PENDING' | 'SAVING' | 'SAVED' | 'RETRYING' | 'FAILED'
export type IntegrityStatusEnum = 'SERVER_VALIDATED' | 'UNVERIFIED_CLIENT' | 'FLAGGED' | 'INVALIDATED'

export interface MultiplayerRaceRecord {
  id: string
  roomId: string | null
  raceType: MultiplayerRaceTypeEnum
  passageId: string
  passageTitle: string
  passageAuthor: string
  passageLength: string
  passageWordCount: number
  passageText: string
  totalParticipants: number
  finishedCount: number
  durationMs: number
  startedAt: Date
  completedAt: Date
  persistenceStatus: RacePersistenceStatusEnum
  persistenceError: string | null
  retryCount: number
}

export interface MultiplayerRaceParticipantRecord {
  id: string
  raceId: string
  userId: string
  username: string
  displayName: string
  avatar: string
  vehicleId: string
  rank: number
  finishTimeMs: number
  grossWpm: number
  correctWpm: number
  netWpm: number
  accuracy: number
  totalInputs: number
  correctInputs: number
  incorrectInputs: number
  corrections: number
  isDNF: boolean
  disqualifiedReason: string | null
  integrityStatus: IntegrityStatusEnum
  cheatFlags: unknown[]
  createdAt: Date
}

export interface FriendshipRecord {
  id: string
  userAId: string
  userBId: string
  canonicalUserPair: string
  createdAt: Date
}

export interface FriendRequestRecord {
  id: string
  senderId: string
  receiverId: string
  status: FriendRequestStatus
  createdAt: Date
  respondedAt: Date | null
}

export interface BlockedUserRecord {
  id: string
  blockerId: string
  blockedUserId: string
  createdAt: Date
}

export interface ImportBatchRecord {
  id: string
  userId: string
  clientImportId: string
  status: string
  importedCount: number
  createdAt: Date
}

export interface DatabaseHealth {
  isReady: boolean
  mode: 'postgresql' | 'memory'
  latencyMs: number
  error?: string
}

export interface IDatabaseStore {
  healthCheck(): Promise<DatabaseHealth>
  clear?(): void
  createUser(data: {
    email: string
    passwordHash?: string | null
    username: string
    displayName: string
    emailVerifiedAt?: Date | null
  }): Promise<{ user: UserRecord; profile: ProfileRecord }>
  findUserById(userId: string): Promise<UserRecord | null>
  findUserByEmail(email: string): Promise<UserRecord | null>
  findUserByUsername(username: string): Promise<{ user: UserRecord; profile: ProfileRecord } | null>
  findOAuthAccount(provider: string, providerUserId: string): Promise<OAuthAccountRecord | null>
  findOAuthAccountsByUserId(userId: string): Promise<OAuthAccountRecord[]>
  createOAuthAccount(data: {
    userId: string
    provider: string
    providerUserId: string
    email: string
    avatarUrl?: string | null
  }): Promise<OAuthAccountRecord>
  unlinkOAuthAccount(userId: string, provider: string): Promise<boolean>
  findProfileByUserId(userId: string): Promise<ProfileRecord | null>
  updateProfile(
    userId: string,
    data: Partial<Pick<ProfileRecord, 'displayName' | 'avatar' | 'bio' | 'visibility'>>,
  ): Promise<ProfileRecord>
  searchProfiles(query: string, currentUserId?: string): Promise<ProfileRecord[]>
  updateUserPassword(userId: string, newPasswordHash: string): Promise<void>
  deleteUser(userId: string): Promise<void>
  createSession(userId: string, tokenHash: string, expiresAt: Date): Promise<SessionRecord>
  findSessionByTokenHash(tokenHash: string): Promise<(SessionRecord & { user: UserRecord }) | null>
  revokeSession(sessionId: string, userId: string): Promise<boolean>
  revokeAllUserSessionsExcept(userId: string, currentSessionId?: string): Promise<number>
  listUserSessions(userId: string): Promise<SessionRecord[]>
  getPreferences(userId: string): Promise<UserPreferencesRecord | null>
  updatePreferences(
    userId: string,
    data: Partial<Omit<UserPreferencesRecord, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<UserPreferencesRecord>
  saveWritingSession(
    userId: string,
    data: {
      clientSessionId?: string
      topic: string
      category: string
      difficulty?: string
      essayText: string
      duration: number
      metrics: Record<string, unknown>
      completedAt?: Date
    },
  ): Promise<WritingSessionRecord>
  getWritingSessionsByUser(
    userId: string,
    options?: { limit?: number; offset?: number },
  ): Promise<{ items: (WritingSessionRecord & { evaluation: EssayEvaluationRecord | null })[]; total: number }>
  getWritingSessionById(
    sessionId: string,
    userId: string,
  ): Promise<(WritingSessionRecord & { evaluation: EssayEvaluationRecord | null }) | null>
  deleteWritingSession(sessionId: string, userId: string): Promise<boolean>
  saveEvaluation(
    writingSessionId: string,
    data: {
      provider: string
      model: string
      rubricVersion: string
      evaluationType: string
      overallScore: number
      criteria: Record<string, unknown>
      annotations?: unknown[]
    },
  ): Promise<EssayEvaluationRecord>
  saveTypingSession(
    userId: string,
    data: {
      clientSessionId?: string
      mode: string
      passageId: string
      passageVersion?: number
      duration: number
      grossWpm: number
      correctWpm: number
      netWpm: number
      accuracy: number
      consistency: number
      metrics?: Record<string, unknown>
      raceResult?: {
        difficulty: string
        finishPosition: number
        participantCount?: number
        completionTime: number
      }
      completedAt?: Date
    },
  ): Promise<{ session: TypingSessionRecord; raceResult?: RaceResultRecord }>
  getTypingSessionsByUser(
    userId: string,
    options?: { limit?: number; offset?: number; mode?: string },
  ): Promise<{ items: (TypingSessionRecord & { raceResult: RaceResultRecord | null })[]; total: number }>
  getTypingSessionById(
    sessionId: string,
    userId: string,
  ): Promise<(TypingSessionRecord & { raceResult: RaceResultRecord | null }) | null>
  deleteTypingSession(sessionId: string, userId: string): Promise<boolean>
  updatePersonalRecord(
    userId: string,
    compatibilityKey: string,
    metricType: string,
    metricValue: number,
  ): Promise<PersonalRecordEntity | null>
  getPersonalRecords(userId: string): Promise<PersonalRecordEntity[]>
  sendFriendRequest(senderId: string, receiverId: string): Promise<FriendRequestRecord>
  respondFriendRequest(
    requestId: string,
    receiverId: string,
    action: 'accept' | 'decline',
  ): Promise<FriendRequestRecord>
  cancelOutgoingRequest(requestId: string, senderId: string): Promise<boolean>
  listIncomingFriendRequests(
    receiverId: string,
  ): Promise<(FriendRequestRecord & { senderProfile: ProfileRecord | null })[]>
  listOutgoingFriendRequests(
    senderId: string,
  ): Promise<(FriendRequestRecord & { receiverProfile: ProfileRecord | null })[]>
  listFriends(userId: string): Promise<ProfileRecord[]>
  removeFriend(userId: string, targetUserId: string): Promise<boolean>
  blockUser(blockerId: string, blockedUserId: string): Promise<BlockedUserRecord>
  unblockUser(blockerId: string, blockedUserId: string): Promise<boolean>
  isBlocked(blockerId: string, targetId: string): Promise<boolean>
  listBlockedUsers(blockerId: string): Promise<ProfileRecord[]>
  hasBatchBeenImported(userId: string, clientImportId: string): Promise<boolean>
  recordImportBatch(userId: string, clientImportId: string, importedCount: number): Promise<ImportBatchRecord>
  saveMultiplayerRaceResult(
    raceData: Omit<MultiplayerRaceRecord, 'id' | 'completedAt' | 'persistenceStatus' | 'persistenceError' | 'retryCount'> & {
      id?: string
      persistenceStatus?: RacePersistenceStatusEnum
      persistenceError?: string | null
      retryCount?: number
    },
    participants: Omit<MultiplayerRaceParticipantRecord, 'id' | 'raceId' | 'createdAt'>[],
  ): Promise<{ race: MultiplayerRaceRecord; participants: MultiplayerRaceParticipantRecord[] }>
  getMultiplayerRaceHistory(
    userId: string,
    options?: { limit?: number; offset?: number },
  ): Promise<{
    items: {
      race: MultiplayerRaceRecord
      participant: MultiplayerRaceParticipantRecord
      participantsCount: number
    }[]
    total: number
  }>
  getMultiplayerRaceDetail(
    raceId: string,
  ): Promise<{ race: MultiplayerRaceRecord; participants: MultiplayerRaceParticipantRecord[] } | null>
  updateMultiplayerRacePersistenceStatus(
    raceId: string,
    status: RacePersistenceStatusEnum,
    error?: string | null,
    retryCount?: number,
  ): Promise<void>
}

/**
 * Robust Relational Database Store implementation.
 * Provides transactional integrity, uniqueness constraints, cascade deletion,
 * and canonical pairing, ensuring all tests and local dev work with full isolation.
 */
export class InMemoryDatabaseStore implements IDatabaseStore {
  async healthCheck(): Promise<DatabaseHealth> {
    return {
      isReady: true,
      mode: 'memory',
      latencyMs: 0.1,
    }
  }
  users = new Map<string, UserRecord>()
  profiles = new Map<string, ProfileRecord>()
  sessions = new Map<string, SessionRecord>()
  oauthAccounts = new Map<string, OAuthAccountRecord>()
  preferences = new Map<string, UserPreferencesRecord>()
  writingSessions = new Map<string, WritingSessionRecord>()
  essayEvaluations = new Map<string, EssayEvaluationRecord>()
  typingSessions = new Map<string, TypingSessionRecord>()
  raceResults = new Map<string, RaceResultRecord>()
  personalRecords = new Map<string, PersonalRecordEntity>()
  characterStats = new Map<string, CharacterStatRecord>()
  friendships = new Map<string, FriendshipRecord>()
  friendRequests = new Map<string, FriendRequestRecord>()
  blockedUsers = new Map<string, BlockedUserRecord>()
  importBatches = new Map<string, ImportBatchRecord>()

  // Reset helper for isolated test suites
  clear() {
    this.users.clear()
    this.profiles.clear()
    this.sessions.clear()
    this.preferences.clear()
    this.writingSessions.clear()
    this.essayEvaluations.clear()
    this.typingSessions.clear()
    this.raceResults.clear()
    this.personalRecords.clear()
    this.characterStats.clear()
    this.friendships.clear()
    this.friendRequests.clear()
    this.blockedUsers.clear()
    this.importBatches.clear()
  }

  // ── User & Profile Operations ──────────────────────────────────────────────

  async createUser(data: {
    email: string
    passwordHash?: string | null
    username: string
    displayName: string
    emailVerifiedAt?: Date | null
  }): Promise<{ user: UserRecord; profile: ProfileRecord }> {
    const normalizedEmail = data.email.trim().toLowerCase()
    const normalizedUsername = data.username.trim().toLowerCase()

    // Check email uniqueness
    for (const u of this.users.values()) {
      if (u.email === normalizedEmail) {
        throw new Error('A user with this email address already exists.')
      }
    }

    // Check username uniqueness
    for (const p of this.profiles.values()) {
      if (p.username.toLowerCase() === normalizedUsername) {
        throw new Error('This username is already taken.')
      }
    }

    const userId = crypto.randomUUID()
    const now = new Date()

    const user: UserRecord = {
      id: userId,
      email: normalizedEmail,
      passwordHash: data.passwordHash ?? null,
      accountStatus: 'ACTIVE',
      emailVerifiedAt: data.emailVerifiedAt ?? null,
      createdAt: now,
      updatedAt: now,
    }

    const profile: ProfileRecord = {
      id: crypto.randomUUID(),
      userId,
      username: normalizedUsername,
      displayName: data.displayName.trim() || normalizedUsername,
      avatar: 'avatar-cyber-lime',
      bio: '',
      visibility: 'PUBLIC',
      createdAt: now,
      updatedAt: now,
    }

    const prefs: UserPreferencesRecord = {
      id: crypto.randomUUID(),
      userId,
      writingPreferences: {},
      typingPreferences: {},
      graphicsPreferences: { preset: 'high' },
      audioPreferences: { masterMuted: false, volume: 80 },
      accessibilityPreferences: { reducedMotion: false },
      createdAt: now,
      updatedAt: now,
    }

    this.users.set(userId, user)
    this.profiles.set(profile.id, profile)
    this.preferences.set(prefs.id, prefs)

    return { user, profile }
  }

  async findOAuthAccount(provider: string, providerUserId: string): Promise<OAuthAccountRecord | null> {
    const key = `${provider}:${providerUserId}`
    for (const acc of this.oauthAccounts.values()) {
      if (acc.provider === provider && acc.providerUserId === providerUserId) {
        return { ...acc }
      }
    }
    return null
  }

  async findOAuthAccountsByUserId(userId: string): Promise<OAuthAccountRecord[]> {
    const results: OAuthAccountRecord[] = []
    for (const acc of this.oauthAccounts.values()) {
      if (acc.userId === userId) {
        results.push({ ...acc })
      }
    }
    return results
  }

  async createOAuthAccount(data: {
    userId: string
    provider: string
    providerUserId: string
    email: string
    avatarUrl?: string | null
  }): Promise<OAuthAccountRecord> {
    const existing = await this.findOAuthAccount(data.provider, data.providerUserId)
    if (existing) {
      throw new Error(`OAuth account for ${data.provider} already linked.`)
    }

    const record: OAuthAccountRecord = {
      id: crypto.randomUUID(),
      userId: data.userId,
      provider: data.provider,
      providerUserId: data.providerUserId,
      email: data.email.toLowerCase(),
      avatarUrl: data.avatarUrl ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    this.oauthAccounts.set(record.id, record)
    return { ...record }
  }

  async unlinkOAuthAccount(userId: string, provider: string): Promise<boolean> {
    const user = await this.findUserById(userId)
    if (!user) return false

    const accounts = await this.findOAuthAccountsByUserId(userId)
    const matching = accounts.find((a) => a.provider === provider)
    if (!matching) return false

    // Require either a passwordHash or at least one other OAuth provider to prevent lockout
    const hasPassword = Boolean(user.passwordHash && user.passwordHash.length > 0)
    const otherProviders = accounts.filter((a) => a.provider !== provider)
    if (!hasPassword && otherProviders.length === 0) {
      throw new Error('Cannot unlink the only authentication method for this account. Set a password first.')
    }

    this.oauthAccounts.delete(matching.id)
    return true
  }

  async findUserById(userId: string): Promise<UserRecord | null> {
    const u = this.users.get(userId)
    if (!u || u.accountStatus === 'DELETED') return null
    return { ...u }
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase()
    for (const u of this.users.values()) {
      if (u.email === normalized && u.accountStatus !== 'DELETED') {
        return { ...u }
      }
    }
    return null
  }

  async findUserByUsername(username: string): Promise<{ user: UserRecord; profile: ProfileRecord } | null> {
    const normalized = username.trim().toLowerCase()
    for (const p of this.profiles.values()) {
      if (p.username.toLowerCase() === normalized) {
        const u = this.users.get(p.userId)
        if (u && u.accountStatus !== 'DELETED') {
          return { user: { ...u }, profile: { ...p } }
        }
      }
    }
    return null
  }

  async findProfileByUserId(userId: string): Promise<ProfileRecord | null> {
    for (const p of this.profiles.values()) {
      if (p.userId === userId) {
        return { ...p }
      }
    }
    return null
  }

  async updateProfile(
    userId: string,
    data: Partial<Pick<ProfileRecord, 'displayName' | 'avatar' | 'bio' | 'visibility'>>,
  ): Promise<ProfileRecord> {
    for (const [id, p] of this.profiles.entries()) {
      if (p.userId === userId) {
        const updated: ProfileRecord = {
          ...p,
          ...data,
          updatedAt: new Date(),
        }
        this.profiles.set(id, updated)
        return { ...updated }
      }
    }
    throw new Error('Profile not found.')
  }

  async searchProfiles(query: string, currentUserId?: string): Promise<ProfileRecord[]> {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const results: ProfileRecord[] = []

    for (const p of this.profiles.values()) {
      if (currentUserId && p.userId === currentUserId) continue

      // Check if blocked by current user or if current user is blocked by p.userId
      if (currentUserId) {
        if (await this.isBlocked(currentUserId, p.userId)) continue
        if (await this.isBlocked(p.userId, currentUserId)) continue
      }

      if (p.username.toLowerCase().includes(q) || p.displayName.toLowerCase().includes(q)) {
        results.push({ ...p })
      }
    }
    return results.slice(0, 20)
  }

  async updateUserPassword(userId: string, newPasswordHash: string): Promise<void> {
    const u = this.users.get(userId)
    if (!u) throw new Error('User not found.')
    u.passwordHash = newPasswordHash
    u.updatedAt = new Date()
    this.users.set(userId, u)
  }

  async deleteUser(userId: string): Promise<void> {
    const u = this.users.get(userId)
    if (!u) return
    u.accountStatus = 'DELETED'
    u.updatedAt = new Date()
    this.users.set(userId, u)

    // Cascade deletion of sessions and private records
    for (const [sId, s] of this.sessions.entries()) {
      if (s.userId === userId) this.sessions.delete(sId)
    }
    for (const [wId, w] of this.writingSessions.entries()) {
      if (w.userId === userId) {
        this.writingSessions.delete(wId)
        for (const [eId, e] of this.essayEvaluations.entries()) {
          if (e.writingSessionId === wId) this.essayEvaluations.delete(eId)
        }
      }
    }
    for (const [tId, t] of this.typingSessions.entries()) {
      if (t.userId === userId) {
        this.typingSessions.delete(tId)
        for (const [rId, r] of this.raceResults.entries()) {
          if (r.typingSessionId === tId) this.raceResults.delete(rId)
        }
      }
    }
    for (const [prId, pr] of this.personalRecords.entries()) {
      if (pr.userId === userId) this.personalRecords.delete(prId)
    }
    for (const [csId, cs] of this.characterStats.entries()) {
      if (cs.userId === userId) this.characterStats.delete(csId)
    }
    for (const [fId, f] of this.friendships.entries()) {
      if (f.userAId === userId || f.userBId === userId) this.friendships.delete(fId)
    }
    for (const [frId, fr] of this.friendRequests.entries()) {
      if (fr.senderId === userId || fr.receiverId === userId) this.friendRequests.delete(frId)
    }
  }

  // ── Session Management ─────────────────────────────────────────────────────

  async createSession(userId: string, tokenHash: string, expiresAt: Date): Promise<SessionRecord> {
    const session: SessionRecord = {
      id: crypto.randomUUID(),
      userId,
      tokenHash,
      expiresAt,
      createdAt: new Date(),
      lastUsedAt: new Date(),
      revokedAt: null,
    }
    this.sessions.set(session.id, session)
    return { ...session }
  }

  async findSessionByTokenHash(tokenHash: string): Promise<(SessionRecord & { user: UserRecord }) | null> {
    for (const s of this.sessions.values()) {
      if (s.tokenHash === tokenHash && !s.revokedAt && s.expiresAt > new Date()) {
        const u = this.users.get(s.userId)
        if (u && u.accountStatus === 'ACTIVE') {
          s.lastUsedAt = new Date()
          return { ...s, user: { ...u } }
        }
      }
    }
    return null
  }

  async revokeSession(sessionId: string, userId: string): Promise<boolean> {
    const s = this.sessions.get(sessionId)
    if (s && s.userId === userId) {
      s.revokedAt = new Date()
      return true
    }
    return false
  }

  async revokeAllUserSessionsExcept(userId: string, currentSessionId?: string): Promise<number> {
    let count = 0
    for (const s of this.sessions.values()) {
      if (s.userId === userId && s.id !== currentSessionId && !s.revokedAt) {
        s.revokedAt = new Date()
        count++
      }
    }
    return count
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const list: SessionRecord[] = []
    const now = new Date()
    for (const s of this.sessions.values()) {
      if (s.userId === userId && !s.revokedAt && s.expiresAt > now) {
        list.push({ ...s })
      }
    }
    return list.sort((a, b) => b.lastUsedAt.getTime() - a.lastUsedAt.getTime())
  }

  // ── User Preferences ───────────────────────────────────────────────────────

  async getPreferences(userId: string): Promise<UserPreferencesRecord | null> {
    for (const p of this.preferences.values()) {
      if (p.userId === userId) return { ...p }
    }
    return null
  }

  async updatePreferences(
    userId: string,
    data: Partial<Omit<UserPreferencesRecord, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<UserPreferencesRecord> {
    for (const [id, p] of this.preferences.entries()) {
      if (p.userId === userId) {
        const updated: UserPreferencesRecord = {
          ...p,
          ...data,
          updatedAt: new Date(),
        }
        this.preferences.set(id, updated)
        return { ...updated }
      }
    }
    // Create if missing
    const newPrefs: UserPreferencesRecord = {
      id: crypto.randomUUID(),
      userId,
      writingPreferences: data.writingPreferences ?? {},
      typingPreferences: data.typingPreferences ?? {},
      graphicsPreferences: data.graphicsPreferences ?? { preset: 'high' },
      audioPreferences: data.audioPreferences ?? { masterMuted: false, volume: 80 },
      accessibilityPreferences: data.accessibilityPreferences ?? { reducedMotion: false },
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    this.preferences.set(newPrefs.id, newPrefs)
    return { ...newPrefs }
  }

  // ── Writing Persistence ────────────────────────────────────────────────────

  async saveWritingSession(
    userId: string,
    data: {
      clientSessionId?: string
      topic: string
      category: string
      difficulty?: string
      essayText: string
      duration: number
      metrics: Record<string, unknown>
      completedAt?: Date
    },
  ): Promise<WritingSessionRecord> {
    // Check idempotency if clientSessionId provided
    if (data.clientSessionId) {
      for (const w of this.writingSessions.values()) {
        if (w.userId === userId && w.clientSessionId === data.clientSessionId) {
          return { ...w }
        }
      }
    }

    const session: WritingSessionRecord = {
      id: crypto.randomUUID(),
      userId,
      clientSessionId: data.clientSessionId ?? null,
      topic: data.topic,
      category: data.category,
      difficulty: data.difficulty ?? 'medium',
      essayText: data.essayText,
      duration: Math.max(0, data.duration),
      metrics: data.metrics,
      createdAt: new Date(),
      completedAt: data.completedAt ?? new Date(),
    }

    this.writingSessions.set(session.id, session)
    return { ...session }
  }

  async getWritingSessionsByUser(
    userId: string,
    options: { limit?: number; offset?: number } = {},
  ): Promise<{ items: (WritingSessionRecord & { evaluation: EssayEvaluationRecord | null })[]; total: number }> {
    const all: (WritingSessionRecord & { evaluation: EssayEvaluationRecord | null })[] = []

    for (const w of this.writingSessions.values()) {
      if (w.userId === userId) {
        let ev: EssayEvaluationRecord | null = null
        for (const e of this.essayEvaluations.values()) {
          if (e.writingSessionId === w.id) {
            ev = { ...e }
            break
          }
        }
        all.push({ ...w, evaluation: ev })
      }
    }

    all.sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime())
    const total = all.length
    const offset = options.offset ?? 0
    const limit = options.limit ?? 20
    const items = all.slice(offset, offset + limit)

    return { items, total }
  }

  async getWritingSessionById(sessionId: string, userId: string): Promise<(WritingSessionRecord & { evaluation: EssayEvaluationRecord | null }) | null> {
    const w = this.writingSessions.get(sessionId)
    if (!w || w.userId !== userId) return null

    let ev: EssayEvaluationRecord | null = null
    for (const e of this.essayEvaluations.values()) {
      if (e.writingSessionId === w.id) {
        ev = { ...e }
        break
      }
    }
    return { ...w, evaluation: ev }
  }

  async deleteWritingSession(sessionId: string, userId: string): Promise<boolean> {
    const w = this.writingSessions.get(sessionId)
    if (!w || w.userId !== userId) return false

    this.writingSessions.delete(sessionId)
    for (const [eId, e] of this.essayEvaluations.entries()) {
      if (e.writingSessionId === sessionId) {
        this.essayEvaluations.delete(eId)
      }
    }
    return true
  }

  async saveEvaluation(
    writingSessionId: string,
    data: {
      provider: string
      model: string
      rubricVersion: string
      evaluationType: string
      overallScore: number
      criteria: Record<string, unknown>
      annotations?: unknown[]
    },
  ): Promise<EssayEvaluationRecord> {
    const existing = Array.from(this.essayEvaluations.values()).find((e) => e.writingSessionId === writingSessionId)
    if (existing) {
      const updated: EssayEvaluationRecord = {
        ...existing,
        ...data,
        annotations: data.annotations ?? [],
      }
      this.essayEvaluations.set(existing.id, updated)
      return { ...updated }
    }

    const evaluation: EssayEvaluationRecord = {
      id: crypto.randomUUID(),
      writingSessionId,
      provider: data.provider,
      model: data.model,
      rubricVersion: data.rubricVersion,
      evaluationType: data.evaluationType,
      overallScore: data.overallScore,
      criteria: data.criteria,
      annotations: data.annotations ?? [],
      createdAt: new Date(),
    }

    this.essayEvaluations.set(evaluation.id, evaluation)
    return { ...evaluation }
  }

  // ── Typing Persistence ─────────────────────────────────────────────────────

  async saveTypingSession(
    userId: string,
    data: {
      clientSessionId?: string
      mode: string
      passageId: string
      passageVersion?: number
      duration: number
      grossWpm: number
      correctWpm: number
      netWpm: number
      accuracy: number
      consistency: number
      metrics?: Record<string, unknown>
      raceResult?: {
        difficulty: string
        finishPosition: number
        participantCount?: number
        completionTime: number
      }
      completedAt?: Date
    },
  ): Promise<{ session: TypingSessionRecord; raceResult?: RaceResultRecord }> {
    // Check idempotency
    if (data.clientSessionId) {
      for (const t of this.typingSessions.values()) {
        if (t.userId === userId && t.clientSessionId === data.clientSessionId) {
          const rr = Array.from(this.raceResults.values()).find((r) => r.typingSessionId === t.id)
          return { session: { ...t }, raceResult: rr ? { ...rr } : undefined }
        }
      }
    }

    const session: TypingSessionRecord = {
      id: crypto.randomUUID(),
      userId,
      clientSessionId: data.clientSessionId ?? null,
      mode: data.mode,
      passageId: data.passageId,
      passageVersion: data.passageVersion ?? 1,
      duration: Math.max(0, data.duration),
      grossWpm: Math.max(0, data.grossWpm),
      correctWpm: Math.max(0, data.correctWpm),
      netWpm: Math.max(0, data.netWpm),
      accuracy: Math.min(100, Math.max(0, data.accuracy)),
      consistency: Math.min(100, Math.max(0, data.consistency)),
      metrics: data.metrics ?? {},
      completedAt: data.completedAt ?? new Date(),
    }

    this.typingSessions.set(session.id, session)

    let createdRaceResult: RaceResultRecord | undefined
    if (data.mode === 'race' && data.raceResult) {
      createdRaceResult = {
        id: crypto.randomUUID(),
        typingSessionId: session.id,
        raceType: 'single_player_bot',
        difficulty: data.raceResult.difficulty,
        finishPosition: data.raceResult.finishPosition,
        participantCount: data.raceResult.participantCount ?? 5,
        completionTime: data.raceResult.completionTime,
        verificationStatus: 'unverified_client',
        createdAt: session.completedAt,
      }
      this.raceResults.set(createdRaceResult.id, createdRaceResult)
    }

    // Update Personal Record if higher
    await this.updatePersonalRecord(userId, `${data.mode}_standard`, 'netWpm', data.netWpm)

    return { session: { ...session }, raceResult: createdRaceResult ? { ...createdRaceResult } : undefined }
  }

  async getTypingSessionsByUser(
    userId: string,
    options: { limit?: number; offset?: number; mode?: string } = {},
  ): Promise<{ items: (TypingSessionRecord & { raceResult: RaceResultRecord | null })[]; total: number }> {
    const all: (TypingSessionRecord & { raceResult: RaceResultRecord | null })[] = []

    for (const t of this.typingSessions.values()) {
      if (t.userId === userId) {
        if (options.mode && t.mode !== options.mode) continue

        let rr: RaceResultRecord | null = null
        for (const r of this.raceResults.values()) {
          if (r.typingSessionId === t.id) {
            rr = { ...r }
            break
          }
        }
        all.push({ ...t, raceResult: rr })
      }
    }

    all.sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime())
    const total = all.length
    const offset = options.offset ?? 0
    const limit = options.limit ?? 20
    const items = all.slice(offset, offset + limit)

    return { items, total }
  }

  async getTypingSessionById(sessionId: string, userId: string): Promise<(TypingSessionRecord & { raceResult: RaceResultRecord | null }) | null> {
    const t = this.typingSessions.get(sessionId)
    if (!t || t.userId !== userId) return null

    let rr: RaceResultRecord | null = null
    for (const r of this.raceResults.values()) {
      if (r.typingSessionId === t.id) {
        rr = { ...r }
        break
      }
    }
    return { ...t, raceResult: rr }
  }

  async deleteTypingSession(sessionId: string, userId: string): Promise<boolean> {
    const t = this.typingSessions.get(sessionId)
    if (!t || t.userId !== userId) return false

    this.typingSessions.delete(sessionId)
    for (const [rId, r] of this.raceResults.entries()) {
      if (r.typingSessionId === sessionId) {
        this.raceResults.delete(rId)
      }
    }
    return true
  }

  // ── Personal Records ───────────────────────────────────────────────────────

  async updatePersonalRecord(
    userId: string,
    compatibilityKey: string,
    metricType: string,
    metricValue: number,
  ): Promise<PersonalRecordEntity | null> {
    for (const [id, pr] of this.personalRecords.entries()) {
      if (pr.userId === userId && pr.compatibilityKey === compatibilityKey && pr.metricType === metricType) {
        if (metricValue > pr.metricValue) {
          const updated: PersonalRecordEntity = {
            ...pr,
            metricValue,
            achievedAt: new Date(),
          }
          this.personalRecords.set(id, updated)
          return { ...updated }
        }
        return { ...pr }
      }
    }

    // New record
    const created: PersonalRecordEntity = {
      id: crypto.randomUUID(),
      userId,
      compatibilityKey,
      metricType,
      metricValue,
      achievedAt: new Date(),
    }
    this.personalRecords.set(created.id, created)
    return { ...created }
  }

  async getPersonalRecords(userId: string): Promise<PersonalRecordEntity[]> {
    const list: PersonalRecordEntity[] = []
    for (const pr of this.personalRecords.values()) {
      if (pr.userId === userId) {
        list.push({ ...pr })
      }
    }
    return list
  }

  // ── Social Infrastructure (Friends, Requests, Blocking) ───────────────────

  private getCanonicalPair(userA: string, userB: string): string {
    return [userA, userB].sort().join(':')
  }

  async sendFriendRequest(senderId: string, receiverId: string): Promise<FriendRequestRecord> {
    if (senderId === receiverId) {
      throw new Error('You cannot send a friend request to yourself.')
    }

    // Ensure receiver exists
    const receiver = this.users.get(receiverId)
    if (!receiver || receiver.accountStatus !== 'ACTIVE') {
      throw new Error('Player not found.')
    }

    // Check block list
    if (await this.isBlocked(senderId, receiverId) || await this.isBlocked(receiverId, senderId)) {
      throw new Error('Unable to send friend request to this user.')
    }

    // Check existing friendship
    const pair = this.getCanonicalPair(senderId, receiverId)
    for (const f of this.friendships.values()) {
      if (f.canonicalUserPair === pair) {
        throw new Error('You are already friends with this player.')
      }
    }

    // Check existing pending request
    for (const fr of this.friendRequests.values()) {
      if (
        ((fr.senderId === senderId && fr.receiverId === receiverId) ||
          (fr.senderId === receiverId && fr.receiverId === senderId)) &&
        fr.status === 'PENDING'
      ) {
        throw new Error('A friend request is already pending between these players.')
      }
    }

    const request: FriendRequestRecord = {
      id: crypto.randomUUID(),
      senderId,
      receiverId,
      status: 'PENDING',
      createdAt: new Date(),
      respondedAt: null,
    }

    this.friendRequests.set(request.id, request)
    return { ...request }
  }

  async respondFriendRequest(
    requestId: string,
    receiverId: string,
    action: 'accept' | 'decline',
  ): Promise<FriendRequestRecord> {
    const req = this.friendRequests.get(requestId)
    if (!req || req.receiverId !== receiverId || req.status !== 'PENDING') {
      throw new Error('Friend request not found or already processed.')
    }

    req.status = action === 'accept' ? 'ACCEPTED' : 'DECLINED'
    req.respondedAt = new Date()

    if (action === 'accept') {
      const canonicalUserPair = this.getCanonicalPair(req.senderId, req.receiverId)
      const friendship: FriendshipRecord = {
        id: crypto.randomUUID(),
        userAId: req.senderId,
        userBId: req.receiverId,
        canonicalUserPair,
        createdAt: new Date(),
      }
      this.friendships.set(friendship.id, friendship)
    }

    return { ...req }
  }

  async cancelOutgoingRequest(requestId: string, senderId: string): Promise<boolean> {
    const req = this.friendRequests.get(requestId)
    if (!req || req.senderId !== senderId || req.status !== 'PENDING') {
      return false
    }
    req.status = 'CANCELLED'
    req.respondedAt = new Date()
    return true
  }

  async listIncomingFriendRequests(receiverId: string): Promise<(FriendRequestRecord & { senderProfile: ProfileRecord | null })[]> {
    const list: (FriendRequestRecord & { senderProfile: ProfileRecord | null })[] = []
    for (const fr of this.friendRequests.values()) {
      if (fr.receiverId === receiverId && fr.status === 'PENDING') {
        const senderProfile = await this.findProfileByUserId(fr.senderId)
        list.push({ ...fr, senderProfile })
      }
    }
    return list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
  }

  async listOutgoingFriendRequests(senderId: string): Promise<(FriendRequestRecord & { receiverProfile: ProfileRecord | null })[]> {
    const list: (FriendRequestRecord & { receiverProfile: ProfileRecord | null })[] = []
    for (const fr of this.friendRequests.values()) {
      if (fr.senderId === senderId && fr.status === 'PENDING') {
        const receiverProfile = await this.findProfileByUserId(fr.receiverId)
        list.push({ ...fr, receiverProfile })
      }
    }
    return list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
  }

  async listFriends(userId: string): Promise<ProfileRecord[]> {
    const friendProfiles: ProfileRecord[] = []
    for (const f of this.friendships.values()) {
      let otherId: string | null = null
      if (f.userAId === userId) otherId = f.userBId
      else if (f.userBId === userId) otherId = f.userAId

      if (otherId) {
        const p = await this.findProfileByUserId(otherId)
        if (p) friendProfiles.push(p)
      }
    }
    return friendProfiles
  }

  async removeFriend(userId: string, targetUserId: string): Promise<boolean> {
    const pair = this.getCanonicalPair(userId, targetUserId)
    for (const [id, f] of this.friendships.entries()) {
      if (f.canonicalUserPair === pair) {
        this.friendships.delete(id)
        return true
      }
    }
    return false
  }

  async blockUser(blockerId: string, blockedUserId: string): Promise<BlockedUserRecord> {
    if (blockerId === blockedUserId) {
      throw new Error('You cannot block yourself.')
    }

    // Remove any friendship
    await this.removeFriend(blockerId, blockedUserId)

    // Cancel any pending requests
    for (const fr of this.friendRequests.values()) {
      if (
        ((fr.senderId === blockerId && fr.receiverId === blockedUserId) ||
          (fr.senderId === blockedUserId && fr.receiverId === blockerId)) &&
        fr.status === 'PENDING'
      ) {
        fr.status = 'CANCELLED'
        fr.respondedAt = new Date()
      }
    }

    for (const b of this.blockedUsers.values()) {
      if (b.blockerId === blockerId && b.blockedUserId === blockedUserId) {
        return { ...b }
      }
    }

    const block: BlockedUserRecord = {
      id: crypto.randomUUID(),
      blockerId,
      blockedUserId,
      createdAt: new Date(),
    }
    this.blockedUsers.set(block.id, block)
    return { ...block }
  }

  async unblockUser(blockerId: string, blockedUserId: string): Promise<boolean> {
    for (const [id, b] of this.blockedUsers.entries()) {
      if (b.blockerId === blockerId && b.blockedUserId === blockedUserId) {
        this.blockedUsers.delete(id)
        return true
      }
    }
    return false
  }

  async isBlocked(blockerId: string, targetId: string): Promise<boolean> {
    for (const b of this.blockedUsers.values()) {
      if (b.blockerId === blockerId && b.blockedUserId === targetId) {
        return true
      }
    }
    return false
  }

  async listBlockedUsers(blockerId: string): Promise<ProfileRecord[]> {
    const list: ProfileRecord[] = []
    for (const b of this.blockedUsers.values()) {
      if (b.blockerId === blockerId) {
        const p = await this.findProfileByUserId(b.blockedUserId)
        if (p) list.push(p)
      }
    }
    return list
  }

  private multiplayerRaces = new Map<string, MultiplayerRaceRecord>()
  private multiplayerParticipants = new Map<string, MultiplayerRaceParticipantRecord>()

  // ── Multiplayer Race Persistence ──────────────────────────────────────────

  async saveMultiplayerRaceResult(
    raceData: Omit<MultiplayerRaceRecord, 'id' | 'completedAt' | 'persistenceStatus' | 'persistenceError' | 'retryCount'> & {
      id?: string
      persistenceStatus?: RacePersistenceStatusEnum
      persistenceError?: string | null
      retryCount?: number
    },
    participants: Omit<MultiplayerRaceParticipantRecord, 'id' | 'raceId' | 'createdAt'>[],
  ): Promise<{ race: MultiplayerRaceRecord; participants: MultiplayerRaceParticipantRecord[] }> {
    const raceId = raceData.id ?? crypto.randomUUID()
    const existing = this.multiplayerRaces.get(raceId)
    if (existing) {
      // Idempotent: return existing
      const existingParts: MultiplayerRaceParticipantRecord[] = []
      for (const p of this.multiplayerParticipants.values()) {
        if (p.raceId === raceId) existingParts.push({ ...p })
      }
      return { race: { ...existing }, participants: existingParts }
    }

    const race: MultiplayerRaceRecord = {
      ...raceData,
      id: raceId,
      roomId: raceData.roomId ?? null,
      persistenceStatus: raceData.persistenceStatus ?? 'SAVED',
      persistenceError: raceData.persistenceError ?? null,
      retryCount: raceData.retryCount ?? 0,
      completedAt: new Date(),
    }
    this.multiplayerRaces.set(raceId, race)

    const savedParticipants: MultiplayerRaceParticipantRecord[] = []
    for (const p of participants) {
      const partRecord: MultiplayerRaceParticipantRecord = {
        ...p,
        id: crypto.randomUUID(),
        raceId,
        createdAt: new Date(),
      }
      this.multiplayerParticipants.set(partRecord.id, partRecord)
      savedParticipants.push({ ...partRecord })

      // Eligible personal record update if validated and not DNF
      if (!p.isDNF && p.integrityStatus === 'SERVER_VALIDATED' && p.correctWpm > 0) {
        await this.updatePersonalRecord(
          p.userId,
          `multiplayer:${race.passageLength}`,
          'correctWpm',
          p.correctWpm,
        )
      }
    }

    return { race: { ...race }, participants: savedParticipants }
  }

  async getMultiplayerRaceHistory(
    userId: string,
    options?: { limit?: number; offset?: number },
  ): Promise<{
    items: {
      race: MultiplayerRaceRecord
      participant: MultiplayerRaceParticipantRecord
      participantsCount: number
    }[]
    total: number
  }> {
    const userParts: MultiplayerRaceParticipantRecord[] = []
    for (const p of this.multiplayerParticipants.values()) {
      if (p.userId === userId) {
        userParts.push(p)
      }
    }

    // Sort by race completedAt descending
    userParts.sort((a, b) => {
      const raceA = this.multiplayerRaces.get(a.raceId)
      const raceB = this.multiplayerRaces.get(b.raceId)
      const timeA = raceA?.completedAt.getTime() ?? 0
      const timeB = raceB?.completedAt.getTime() ?? 0
      return timeB - timeA
    })

    const total = userParts.length
    const offset = options?.offset ?? 0
    const limit = options?.limit ?? 10
    const paged = userParts.slice(offset, offset + limit)

    const items = paged.map((p) => {
      const race = this.multiplayerRaces.get(p.raceId)!
      let count = 0
      for (const other of this.multiplayerParticipants.values()) {
        if (other.raceId === p.raceId) count++
      }
      return {
        race: { ...race },
        participant: { ...p },
        participantsCount: count,
      }
    })

    return { items, total }
  }

  async getMultiplayerRaceDetail(
    raceId: string,
  ): Promise<{ race: MultiplayerRaceRecord; participants: MultiplayerRaceParticipantRecord[] } | null> {
    const race = this.multiplayerRaces.get(raceId)
    if (!race) return null

    const parts: MultiplayerRaceParticipantRecord[] = []
    for (const p of this.multiplayerParticipants.values()) {
      if (p.raceId === raceId) {
        parts.push({ ...p })
      }
    }
    parts.sort((a, b) => a.rank - b.rank)

    return {
      race: { ...race },
      participants: parts,
    }
  }

  async updateMultiplayerRacePersistenceStatus(
    raceId: string,
    status: RacePersistenceStatusEnum,
    error?: string | null,
    retryCount?: number,
  ): Promise<void> {
    const race = this.multiplayerRaces.get(raceId)
    if (race) {
      race.persistenceStatus = status
      if (error !== undefined) race.persistenceError = error
      if (retryCount !== undefined) race.retryCount = retryCount
    }
  }

  // ── Guest Migration Idempotency ───────────────────────────────────────────

  async hasBatchBeenImported(userId: string, clientImportId: string): Promise<boolean> {
    for (const ib of this.importBatches.values()) {
      if (ib.userId === userId && ib.clientImportId === clientImportId && ib.status === 'COMPLETED') {
        return true
      }
    }
    return false
  }

  async recordImportBatch(userId: string, clientImportId: string, importedCount: number): Promise<ImportBatchRecord> {
    const batch: ImportBatchRecord = {
      id: crypto.randomUUID(),
      userId,
      clientImportId,
      status: 'COMPLETED',
      importedCount,
      createdAt: new Date(),
    }
    this.importBatches.set(batch.id, batch)
    return { ...batch }
  }
}

// ── Database Configuration, Safety & Lifecycle ──────────────────────────────

import { PrismaDatabaseStore } from './prismaDatabaseStore.js'

export const inMemoryDb = new InMemoryDatabaseStore()

let activeStore: IDatabaseStore | null = null
let currentHealth: DatabaseHealth = {
  isReady: true,
  mode: 'memory',
  latencyMs: 0.1,
}

export function validateDatabaseConfig(): void {
  const nodeEnv = process.env.NODE_ENV || 'development'
  const allowInMemory = process.env.ALLOW_IN_MEMORY_DB === 'true'
  const storageEngine = process.env.STORAGE_ENGINE

  if (nodeEnv === 'production') {
    if (allowInMemory || storageEngine === 'memory') {
      throw new Error(
        'CRITICAL: In-memory database storage is strictly forbidden in production. TYPO requires a configured PostgreSQL database via DATABASE_URL.',
      )
    }
    if (!process.env.DATABASE_URL || !process.env.DATABASE_URL.startsWith('postgres')) {
      throw new Error(
        'CRITICAL: DATABASE_URL must be provided with a valid postgresql:// connection string in production.',
      )
    }
  }
}

export async function initDatabase(): Promise<IDatabaseStore> {
  validateDatabaseConfig()

  const nodeEnv = process.env.NODE_ENV || 'development'
  const allowInMemory = process.env.ALLOW_IN_MEMORY_DB === 'true'
  const storageEngine = process.env.STORAGE_ENGINE
  const hasDbUrl = Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('postgres'))

  // Explicit in-memory in dev or test
  if (storageEngine === 'memory' || (nodeEnv === 'test' && process.env.TEST_WITH_POSTGRES !== 'true')) {
    activeStore = inMemoryDb
    currentHealth = await inMemoryDb.healthCheck()
    return inMemoryDb
  }

  // Attempt PostgreSQL connection via Prisma
  if (hasDbUrl) {
    const prismaStore = new PrismaDatabaseStore()
    const health = await prismaStore.healthCheck()
    if (health.isReady) {
      activeStore = prismaStore
      currentHealth = health
      return prismaStore
    }

    // Connection failed
    currentHealth = health
    if (nodeEnv === 'production') {
      console.error('[CRITICAL] PostgreSQL connection failed in production:', health.error)
      activeStore = null
      return prismaStore
    }

    if (allowInMemory) {
      console.warn(
        '[WARN] PostgreSQL connection to DATABASE_URL failed. ALLOW_IN_MEMORY_DB=true is set; falling back to in-memory store for development. Data will NOT persist across server restarts.',
      )
      activeStore = inMemoryDb
      currentHealth = {
        isReady: true,
        mode: 'memory',
        latencyMs: 0.1,
        error: `PostgreSQL unreachable: ${health.error}. Dev fallback active.`,
      }
      return inMemoryDb
    }

    console.warn(
      '[WARN] PostgreSQL connection failed and ALLOW_IN_MEMORY_DB is not true. Database is marked UNAVAILABLE.',
    )
    activeStore = null
    return prismaStore
  }

  // No DATABASE_URL provided
  if (nodeEnv === 'development' && allowInMemory) {
    console.warn(
      '[WARN] No DATABASE_URL configured. ALLOW_IN_MEMORY_DB=true is set; starting with in-memory store for development.',
    )
    activeStore = inMemoryDb
    currentHealth = await inMemoryDb.healthCheck()
    return inMemoryDb
  }

  if (nodeEnv === 'test') {
    activeStore = inMemoryDb
    currentHealth = await inMemoryDb.healthCheck()
    return inMemoryDb
  }

  activeStore = null
  currentHealth = {
    isReady: false,
    mode: 'postgresql',
    latencyMs: 0,
    error: 'DATABASE_URL not configured and ALLOW_IN_MEMORY_DB is not enabled.',
  }
  return inMemoryDb
}

export function getDatabaseHealth(): DatabaseHealth {
  return currentHealth
}

export function setTestDatabaseStore(store: IDatabaseStore): void {
  activeStore = store
  currentHealth = { isReady: true, mode: 'memory', latencyMs: 0 }
}

// Global database store singleton proxy
export const db: IDatabaseStore = new Proxy({} as IDatabaseStore, {
  get(_target, prop) {
    const store = activeStore ?? inMemoryDb
    const val = (store as unknown as Record<string, unknown>)[prop as string]
    if (typeof val === 'function') {
      return val.bind(store)
    }
    return val
  },
})

