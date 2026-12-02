import { prisma } from './prisma.js'
import type {
  ProfileVisibility,
  Prisma,
} from '@prisma/client'
import type {
  IDatabaseStore,
  UserRecord,
  ProfileRecord,
  SessionRecord,
  UserPreferencesRecord,
  WritingSessionRecord,
  EssayEvaluationRecord,
  TypingSessionRecord,
  RaceResultRecord,
  PersonalRecordEntity,
  FriendRequestRecord,
  BlockedUserRecord,
  ImportBatchRecord,
  MultiplayerRaceRecord,
  MultiplayerRaceParticipantRecord,
  RacePersistenceStatusEnum,
  OAuthAccountRecord,
  DatabaseHealth,
} from './databaseStore.js'

function getCanonicalPair(userA: string, userB: string): string {
  return [userA, userB].sort().join(':')
}

export class PrismaDatabaseStore implements IDatabaseStore {
  async healthCheck(): Promise<DatabaseHealth> {
    const start = performance.now()
    try {
      await prisma.$queryRawUnsafe('SELECT 1')
      const latencyMs = Math.round((performance.now() - start) * 100) / 100
      return {
        isReady: true,
        mode: 'postgresql',
        latencyMs,
      }
    } catch (err) {
      const latencyMs = Math.round((performance.now() - start) * 100) / 100
      return {
        isReady: false,
        mode: 'postgresql',
        latencyMs,
        error: err instanceof Error ? err.message : 'Database ping failed',
      }
    }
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

    try {
      return await prisma.$transaction(async (tx) => {
        const existingEmail = await tx.user.findUnique({
          where: { email: normalizedEmail },
        })
        if (existingEmail && existingEmail.accountStatus !== 'DELETED') {
          throw new Error('A user with this email address already exists.')
        }

        const existingProfile = await tx.profile.findUnique({
          where: { username: normalizedUsername },
        })
        if (existingProfile) {
          throw new Error('This username is already taken.')
        }

        const user = await tx.user.create({
          data: {
            email: normalizedEmail,
            passwordHash: data.passwordHash ?? null,
            accountStatus: 'ACTIVE',
            emailVerifiedAt: data.emailVerifiedAt ?? null,
          },
        })

        const profile = await tx.profile.create({
          data: {
            userId: user.id,
            username: normalizedUsername,
            displayName: data.displayName.trim() || normalizedUsername,
            avatar: 'avatar-cyber-lime',
            bio: '',
            visibility: 'PUBLIC',
          },
        })

        await tx.userPreferences.create({
          data: {
            userId: user.id,
            writingPreferences: {},
            typingPreferences: {},
            graphicsPreferences: { preset: 'high' },
            audioPreferences: { masterMuted: false, volume: 80 },
            accessibilityPreferences: { reducedMotion: false },
          },
        })

        return {
          user: {
            id: user.id,
            email: user.email,
            passwordHash: user.passwordHash,
            accountStatus: user.accountStatus,
            emailVerifiedAt: user.emailVerifiedAt,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
          },
          profile: {
            id: profile.id,
            userId: profile.userId,
            username: profile.username,
            displayName: profile.displayName,
            avatar: profile.avatar,
            bio: profile.bio,
            visibility: profile.visibility,
            createdAt: profile.createdAt,
            updatedAt: profile.updatedAt,
          },
        }
      }, { maxWait: 15000, timeout: 30000 })
    } catch (err: unknown) {
      if (err instanceof Error) {
        if (err.message.includes('already exists') || err.message.includes('already taken')) {
          throw err
        }
      }
      const pErr = err as { code?: string; meta?: { target?: string[] } }
      if (pErr?.code === 'P2002') {
        const target = pErr.meta?.target || []
        if (target.includes('email')) {
          throw new Error('A user with this email address already exists.')
        }
        if (target.includes('username')) {
          throw new Error('This username is already taken.')
        }
      }
      throw err
    }
  }

  async findUserById(userId: string): Promise<UserRecord | null> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    })
    if (!user || user.accountStatus === 'DELETED') return null
    return {
      id: user.id,
      email: user.email,
      passwordHash: user.passwordHash,
      accountStatus: user.accountStatus,
      emailVerifiedAt: user.emailVerifiedAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    })
    if (!user || user.accountStatus === 'DELETED') return null
    return {
      id: user.id,
      email: user.email,
      passwordHash: user.passwordHash,
      accountStatus: user.accountStatus,
      emailVerifiedAt: user.emailVerifiedAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }
  }

  async findUserByUsername(username: string): Promise<{ user: UserRecord; profile: ProfileRecord } | null> {
    const profile = await prisma.profile.findUnique({
      where: { username: username.trim().toLowerCase() },
      include: { user: true },
    })
    if (!profile || !profile.user || profile.user.accountStatus === 'DELETED') return null
    return {
      user: {
        id: profile.user.id,
        email: profile.user.email,
        passwordHash: profile.user.passwordHash,
        accountStatus: profile.user.accountStatus,
        emailVerifiedAt: profile.user.emailVerifiedAt,
        createdAt: profile.user.createdAt,
        updatedAt: profile.user.updatedAt,
      },
      profile: {
        id: profile.id,
        userId: profile.userId,
        username: profile.username,
        displayName: profile.displayName,
        avatar: profile.avatar,
        bio: profile.bio,
        visibility: profile.visibility,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt,
      },
    }
  }

  async findOAuthAccount(provider: string, providerUserId: string): Promise<OAuthAccountRecord | null> {
    const acc = await prisma.oAuthAccount.findUnique({
      where: {
        provider_providerUserId: {
          provider,
          providerUserId,
        },
      },
    })
    if (!acc) return null
    return {
      id: acc.id,
      userId: acc.userId,
      provider: acc.provider,
      providerUserId: acc.providerUserId,
      email: acc.email,
      avatarUrl: acc.avatarUrl,
      createdAt: acc.createdAt,
      updatedAt: acc.updatedAt,
    }
  }

  async findOAuthAccountsByUserId(userId: string): Promise<OAuthAccountRecord[]> {
    const accounts = await prisma.oAuthAccount.findMany({
      where: { userId },
    })
    return accounts.map((acc) => ({
      id: acc.id,
      userId: acc.userId,
      provider: acc.provider,
      providerUserId: acc.providerUserId,
      email: acc.email,
      avatarUrl: acc.avatarUrl,
      createdAt: acc.createdAt,
      updatedAt: acc.updatedAt,
    }))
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

    const created = await prisma.oAuthAccount.create({
      data: {
        userId: data.userId,
        provider: data.provider,
        providerUserId: data.providerUserId,
        email: data.email.trim().toLowerCase(),
        avatarUrl: data.avatarUrl ?? null,
      },
    })

    return {
      id: created.id,
      userId: created.userId,
      provider: created.provider,
      providerUserId: created.providerUserId,
      email: created.email,
      avatarUrl: created.avatarUrl,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
    }
  }

  async unlinkOAuthAccount(userId: string, provider: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { oauthAccounts: true },
    })
    if (!user) return false

    const matching = user.oauthAccounts.find((a) => a.provider === provider)
    if (!matching) return false

    const hasPassword = Boolean(user.passwordHash && user.passwordHash.length > 0)
    const otherProviders = user.oauthAccounts.filter((a) => a.provider !== provider)
    if (!hasPassword && otherProviders.length === 0) {
      throw new Error('Cannot unlink the only authentication method for this account. Set a password first.')
    }

    await prisma.oAuthAccount.delete({
      where: { id: matching.id },
    })
    return true
  }

  async findProfileByUserId(userId: string): Promise<ProfileRecord | null> {
    const profile = await prisma.profile.findUnique({
      where: { userId },
    })
    if (!profile) return null
    return {
      id: profile.id,
      userId: profile.userId,
      username: profile.username,
      displayName: profile.displayName,
      avatar: profile.avatar,
      bio: profile.bio,
      visibility: profile.visibility,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    }
  }

  async updateProfile(
    userId: string,
    data: Partial<Pick<ProfileRecord, 'displayName' | 'avatar' | 'bio' | 'visibility'>>,
  ): Promise<ProfileRecord> {
    const profile = await prisma.profile.update({
      where: { userId },
      data: {
        ...(data.displayName ? { displayName: data.displayName } : {}),
        ...(data.avatar ? { avatar: data.avatar } : {}),
        ...(data.bio !== undefined ? { bio: data.bio } : {}),
        ...(data.visibility ? { visibility: data.visibility as ProfileVisibility } : {}),
      },
    })
    return {
      id: profile.id,
      userId: profile.userId,
      username: profile.username,
      displayName: profile.displayName,
      avatar: profile.avatar,
      bio: profile.bio,
      visibility: profile.visibility,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    }
  }

  async searchProfiles(query: string, currentUserId?: string): Promise<ProfileRecord[]> {
    const q = query.trim().toLowerCase()
    if (!q) return []

    // Fetch user blocks if authenticated
    let blockedIds: string[] = []
    if (currentUserId) {
      const blocks = await prisma.blockedUser.findMany({
        where: {
          OR: [{ blockerId: currentUserId }, { blockedUserId: currentUserId }],
        },
      })
      blockedIds = blocks.map((b) => (b.blockerId === currentUserId ? b.blockedUserId : b.blockerId))
    }

    const profiles = await prisma.profile.findMany({
      where: {
        AND: [
          currentUserId ? { userId: { not: currentUserId } } : {},
          blockedIds.length > 0 ? { userId: { notIn: blockedIds } } : {},
          {
            OR: [
              { username: { contains: q, mode: 'insensitive' } },
              { displayName: { contains: q, mode: 'insensitive' } },
            ],
          },
        ],
      },
      take: 20,
    })

    return profiles.map((p) => ({
      id: p.id,
      userId: p.userId,
      username: p.username,
      displayName: p.displayName,
      avatar: p.avatar,
      bio: p.bio,
      visibility: p.visibility,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    }))
  }

  async updateUserPassword(userId: string, newPasswordHash: string): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash },
    })
  }

  async deleteUser(userId: string): Promise<void> {
    await prisma.$transaction(
      async (tx) => {
        await tx.user.update({
          where: { id: userId },
          data: { accountStatus: 'DELETED' },
        })
        await tx.session.deleteMany({ where: { userId } })
        await tx.writingSession.deleteMany({ where: { userId } })
        await tx.typingSession.deleteMany({ where: { userId } })
        await tx.personalRecord.deleteMany({ where: { userId } })
        await tx.characterStatistic.deleteMany({ where: { userId } })
        await tx.friendship.deleteMany({
          where: { OR: [{ userAId: userId }, { userBId: userId }] },
        })
        await tx.friendRequest.deleteMany({
          where: { OR: [{ senderId: userId }, { receiverId: userId }] },
        })
      },
      {
        timeout: 15000,
        maxWait: 5000,
      }
    )
  }

  // ── Session Management ─────────────────────────────────────────────────────

  async createSession(userId: string, tokenHash: string, expiresAt: Date): Promise<SessionRecord> {
    const session = await prisma.session.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
      },
    })
    return {
      id: session.id,
      userId: session.userId,
      tokenHash: session.tokenHash,
      expiresAt: session.expiresAt,
      createdAt: session.createdAt,
      lastUsedAt: session.lastUsedAt,
      revokedAt: session.revokedAt,
    }
  }

  async findSessionByTokenHash(tokenHash: string): Promise<(SessionRecord & { user: UserRecord }) | null> {
    const session = await prisma.session.findUnique({
      where: { tokenHash },
      include: { user: true },
    })
    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      return null
    }
    if (!session.user || session.user.accountStatus !== 'ACTIVE') {
      return null
    }

    // Touch session asynchronously
    prisma.session
      .update({
        where: { id: session.id },
        data: { lastUsedAt: new Date() },
      })
      .catch(() => {})

    return {
      id: session.id,
      userId: session.userId,
      tokenHash: session.tokenHash,
      expiresAt: session.expiresAt,
      createdAt: session.createdAt,
      lastUsedAt: session.lastUsedAt,
      revokedAt: session.revokedAt,
      user: {
        id: session.user.id,
        email: session.user.email,
        passwordHash: session.user.passwordHash,
        accountStatus: session.user.accountStatus,
        emailVerifiedAt: session.user.emailVerifiedAt,
        createdAt: session.user.createdAt,
        updatedAt: session.user.updatedAt,
      },
    }
  }

  async revokeSession(sessionId: string, userId: string): Promise<boolean> {
    const res = await prisma.session.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    })
    return res.count > 0
  }

  async revokeAllUserSessionsExcept(userId: string, currentSessionId?: string): Promise<number> {
    const res = await prisma.session.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(currentSessionId ? { id: { not: currentSessionId } } : {}),
      },
      data: { revokedAt: new Date() },
    })
    return res.count
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const sessions = await prisma.session.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { lastUsedAt: 'desc' },
    })
    return sessions.map((s) => ({
      id: s.id,
      userId: s.userId,
      tokenHash: s.tokenHash,
      expiresAt: s.expiresAt,
      createdAt: s.createdAt,
      lastUsedAt: s.lastUsedAt,
      revokedAt: s.revokedAt,
    }))
  }

  // ── Preferences ────────────────────────────────────────────────────────────

  async getPreferences(userId: string): Promise<UserPreferencesRecord | null> {
    const prefs = await prisma.userPreferences.findUnique({
      where: { userId },
    })
    if (!prefs) return null
    return {
      id: prefs.id,
      userId: prefs.userId,
      writingPreferences: prefs.writingPreferences as Record<string, unknown>,
      typingPreferences: prefs.typingPreferences as Record<string, unknown>,
      graphicsPreferences: prefs.graphicsPreferences as Record<string, unknown>,
      audioPreferences: prefs.audioPreferences as Record<string, unknown>,
      accessibilityPreferences: prefs.accessibilityPreferences as Record<string, unknown>,
      createdAt: prefs.createdAt,
      updatedAt: prefs.updatedAt,
    }
  }

  async updatePreferences(
    userId: string,
    data: Partial<Omit<UserPreferencesRecord, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<UserPreferencesRecord> {
    const prefs = await prisma.userPreferences.upsert({
      where: { userId },
      create: {
        userId,
        writingPreferences: (data.writingPreferences as Prisma.InputJsonValue) ?? {},
        typingPreferences: (data.typingPreferences as Prisma.InputJsonValue) ?? {},
        graphicsPreferences: (data.graphicsPreferences as Prisma.InputJsonValue) ?? { preset: 'high' },
        audioPreferences: (data.audioPreferences as Prisma.InputJsonValue) ?? { masterMuted: false, volume: 80 },
        accessibilityPreferences: (data.accessibilityPreferences as Prisma.InputJsonValue) ?? { reducedMotion: false },
      },
      update: {
        ...(data.writingPreferences ? { writingPreferences: data.writingPreferences as Prisma.InputJsonValue } : {}),
        ...(data.typingPreferences ? { typingPreferences: data.typingPreferences as Prisma.InputJsonValue } : {}),
        ...(data.graphicsPreferences ? { graphicsPreferences: data.graphicsPreferences as Prisma.InputJsonValue } : {}),
        ...(data.audioPreferences ? { audioPreferences: data.audioPreferences as Prisma.InputJsonValue } : {}),
        ...(data.accessibilityPreferences ? { accessibilityPreferences: data.accessibilityPreferences as Prisma.InputJsonValue } : {}),
      },
    })
    return {
      id: prefs.id,
      userId: prefs.userId,
      writingPreferences: prefs.writingPreferences as Record<string, unknown>,
      typingPreferences: prefs.typingPreferences as Record<string, unknown>,
      graphicsPreferences: prefs.graphicsPreferences as Record<string, unknown>,
      audioPreferences: prefs.audioPreferences as Record<string, unknown>,
      accessibilityPreferences: prefs.accessibilityPreferences as Record<string, unknown>,
      createdAt: prefs.createdAt,
      updatedAt: prefs.updatedAt,
    }
  }

  // ── Writing Sessions ───────────────────────────────────────────────────────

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
    if (data.clientSessionId) {
      const existing = await prisma.writingSession.findFirst({
        where: { userId, clientSessionId: data.clientSessionId },
      })
      if (existing) {
        return {
          id: existing.id,
          userId: existing.userId,
          clientSessionId: existing.clientSessionId,
          topic: existing.topic,
          category: existing.category,
          difficulty: existing.difficulty,
          essayText: existing.essayText,
          duration: existing.duration,
          metrics: existing.metrics as Record<string, unknown>,
          createdAt: existing.createdAt,
          completedAt: existing.completedAt,
        }
      }
    }

    const session = await prisma.writingSession.create({
      data: {
        userId,
        clientSessionId: data.clientSessionId ?? null,
        topic: data.topic,
        category: data.category,
        difficulty: data.difficulty ?? 'medium',
        essayText: data.essayText,
        duration: Math.max(0, data.duration),
        metrics: data.metrics as Prisma.InputJsonValue,
        completedAt: data.completedAt ?? new Date(),
      },
    })

    return {
      id: session.id,
      userId: session.userId,
      clientSessionId: session.clientSessionId,
      topic: session.topic,
      category: session.category,
      difficulty: session.difficulty,
      essayText: session.essayText,
      duration: session.duration,
      metrics: session.metrics as Record<string, unknown>,
      createdAt: session.createdAt,
      completedAt: session.completedAt,
    }
  }

  async getWritingSessionsByUser(
    userId: string,
    options: { limit?: number; offset?: number } = {},
  ): Promise<{ items: (WritingSessionRecord & { evaluation: EssayEvaluationRecord | null })[]; total: number }> {
    const limit = options.limit ?? 20
    const offset = options.offset ?? 0

    const [total, sessions] = await Promise.all([
      prisma.writingSession.count({ where: { userId } }),
      prisma.writingSession.findMany({
        where: { userId },
        include: { evaluation: true },
        orderBy: { completedAt: 'desc' },
        skip: offset,
        take: limit,
      }),
    ])

    const items = sessions.map((s) => ({
      id: s.id,
      userId: s.userId,
      clientSessionId: s.clientSessionId,
      topic: s.topic,
      category: s.category,
      difficulty: s.difficulty,
      essayText: s.essayText,
      duration: s.duration,
      metrics: s.metrics as Record<string, unknown>,
      createdAt: s.createdAt,
      completedAt: s.completedAt,
      evaluation: s.evaluation
        ? {
            id: s.evaluation.id,
            writingSessionId: s.evaluation.writingSessionId,
            provider: s.evaluation.provider,
            model: s.evaluation.model,
            rubricVersion: s.evaluation.rubricVersion,
            evaluationType: s.evaluation.evaluationType,
            overallScore: s.evaluation.overallScore,
            criteria: s.evaluation.criteria as Record<string, unknown>,
            annotations: s.evaluation.annotations as unknown[],
            createdAt: s.evaluation.createdAt,
          }
        : null,
    }))

    return { items, total }
  }

  async getWritingSessionById(
    sessionId: string,
    userId: string,
  ): Promise<(WritingSessionRecord & { evaluation: EssayEvaluationRecord | null }) | null> {
    const session = await prisma.writingSession.findFirst({
      where: { id: sessionId, userId },
      include: { evaluation: true },
    })
    if (!session) return null

    return {
      id: session.id,
      userId: session.userId,
      clientSessionId: session.clientSessionId,
      topic: session.topic,
      category: session.category,
      difficulty: session.difficulty,
      essayText: session.essayText,
      duration: session.duration,
      metrics: session.metrics as Record<string, unknown>,
      createdAt: session.createdAt,
      completedAt: session.completedAt,
      evaluation: session.evaluation
        ? {
            id: session.evaluation.id,
            writingSessionId: session.evaluation.writingSessionId,
            provider: session.evaluation.provider,
            model: session.evaluation.model,
            rubricVersion: session.evaluation.rubricVersion,
            evaluationType: session.evaluation.evaluationType,
            overallScore: session.evaluation.overallScore,
            criteria: session.evaluation.criteria as Record<string, unknown>,
            annotations: session.evaluation.annotations as unknown[],
            createdAt: session.evaluation.createdAt,
          }
        : null,
    }
  }

  async deleteWritingSession(sessionId: string, userId: string): Promise<boolean> {
    const res = await prisma.writingSession.deleteMany({
      where: { id: sessionId, userId },
    })
    return res.count > 0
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
    const evaluation = await prisma.essayEvaluation.upsert({
      where: { writingSessionId },
      create: {
        writingSessionId,
        provider: data.provider,
        model: data.model,
        rubricVersion: data.rubricVersion,
        evaluationType: data.evaluationType,
        overallScore: data.overallScore,
        criteria: data.criteria as Prisma.InputJsonValue,
        annotations: (data.annotations as Prisma.InputJsonValue) ?? [],
      },
      update: {
        provider: data.provider,
        model: data.model,
        rubricVersion: data.rubricVersion,
        evaluationType: data.evaluationType,
        overallScore: data.overallScore,
        criteria: data.criteria as Prisma.InputJsonValue,
        annotations: (data.annotations as Prisma.InputJsonValue) ?? [],
      },
    })

    return {
      id: evaluation.id,
      writingSessionId: evaluation.writingSessionId,
      provider: evaluation.provider,
      model: evaluation.model,
      rubricVersion: evaluation.rubricVersion,
      evaluationType: evaluation.evaluationType,
      overallScore: evaluation.overallScore,
      criteria: evaluation.criteria as Record<string, unknown>,
      annotations: evaluation.annotations as unknown[],
      createdAt: evaluation.createdAt,
    }
  }

  // ── Typing Sessions ────────────────────────────────────────────────────────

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
    if (data.clientSessionId) {
      const existing = await prisma.typingSession.findFirst({
        where: { userId, clientSessionId: data.clientSessionId },
        include: { raceResult: true },
      })
      if (existing) {
        return {
          session: {
            id: existing.id,
            userId: existing.userId,
            clientSessionId: existing.clientSessionId,
            mode: existing.mode,
            passageId: existing.passageId,
            passageVersion: existing.passageVersion,
            duration: existing.duration,
            grossWpm: existing.grossWpm,
            correctWpm: existing.correctWpm,
            netWpm: existing.netWpm,
            accuracy: existing.accuracy,
            consistency: existing.consistency,
            metrics: existing.metrics as Record<string, unknown>,
            completedAt: existing.completedAt,
          },
          raceResult: existing.raceResult
            ? {
                id: existing.raceResult.id,
                typingSessionId: existing.raceResult.typingSessionId,
                raceType: existing.raceResult.raceType,
                difficulty: existing.raceResult.difficulty,
                finishPosition: existing.raceResult.finishPosition,
                participantCount: existing.raceResult.participantCount,
                completionTime: existing.raceResult.completionTime,
                verificationStatus: existing.raceResult.verificationStatus,
                createdAt: existing.raceResult.createdAt,
              }
            : undefined,
        }
      }
    }

    return await prisma.$transaction(async (tx) => {
      const session = await tx.typingSession.create({
        data: {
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
          metrics: (data.metrics as Prisma.InputJsonValue) ?? {},
          completedAt: data.completedAt ?? new Date(),
        },
      })

      let raceResultRecord: RaceResultRecord | undefined
      if (data.mode === 'race' && data.raceResult) {
        const rr = await tx.raceResult.create({
          data: {
            typingSessionId: session.id,
            raceType: 'single_player_bot',
            difficulty: data.raceResult.difficulty,
            finishPosition: data.raceResult.finishPosition,
            participantCount: data.raceResult.participantCount ?? 5,
            completionTime: data.raceResult.completionTime,
            verificationStatus: 'unverified_client',
            createdAt: session.completedAt,
          },
        })
        raceResultRecord = {
          id: rr.id,
          typingSessionId: rr.typingSessionId,
          raceType: rr.raceType,
          difficulty: rr.difficulty,
          finishPosition: rr.finishPosition,
          participantCount: rr.participantCount,
          completionTime: rr.completionTime,
          verificationStatus: rr.verificationStatus,
          createdAt: rr.createdAt,
        }
      }

      // Upsert Personal Record inside transaction
      await this.updatePersonalRecord(userId, `${data.mode}_standard`, 'netWpm', data.netWpm)

      return {
        session: {
          id: session.id,
          userId: session.userId,
          clientSessionId: session.clientSessionId,
          mode: session.mode,
          passageId: session.passageId,
          passageVersion: session.passageVersion,
          duration: session.duration,
          grossWpm: session.grossWpm,
          correctWpm: session.correctWpm,
          netWpm: session.netWpm,
          accuracy: session.accuracy,
          consistency: session.consistency,
          metrics: session.metrics as Record<string, unknown>,
          completedAt: session.completedAt,
        },
        raceResult: raceResultRecord,
      }
    }, { maxWait: 10000, timeout: 20000 })
  }

  async getTypingSessionsByUser(
    userId: string,
    options: { limit?: number; offset?: number; mode?: string } = {},
  ): Promise<{ items: (TypingSessionRecord & { raceResult: RaceResultRecord | null })[]; total: number }> {
    const limit = options.limit ?? 20
    const offset = options.offset ?? 0
    const where = {
      userId,
      ...(options.mode ? { mode: options.mode } : {}),
    }

    const [total, sessions] = await Promise.all([
      prisma.typingSession.count({ where }),
      prisma.typingSession.findMany({
        where,
        include: { raceResult: true },
        orderBy: { completedAt: 'desc' },
        skip: offset,
        take: limit,
      }),
    ])

    const items = sessions.map((s) => ({
      id: s.id,
      userId: s.userId,
      clientSessionId: s.clientSessionId,
      mode: s.mode,
      passageId: s.passageId,
      passageVersion: s.passageVersion,
      duration: s.duration,
      grossWpm: s.grossWpm,
      correctWpm: s.correctWpm,
      netWpm: s.netWpm,
      accuracy: s.accuracy,
      consistency: s.consistency,
      metrics: s.metrics as Record<string, unknown>,
      completedAt: s.completedAt,
      raceResult: s.raceResult
        ? {
            id: s.raceResult.id,
            typingSessionId: s.raceResult.typingSessionId,
            raceType: s.raceResult.raceType,
            difficulty: s.raceResult.difficulty,
            finishPosition: s.raceResult.finishPosition,
            participantCount: s.raceResult.participantCount,
            completionTime: s.raceResult.completionTime,
            verificationStatus: s.raceResult.verificationStatus,
            createdAt: s.raceResult.createdAt,
          }
        : null,
    }))

    return { items, total }
  }

  async getTypingSessionById(
    sessionId: string,
    userId: string,
  ): Promise<(TypingSessionRecord & { raceResult: RaceResultRecord | null }) | null> {
    const session = await prisma.typingSession.findFirst({
      where: { id: sessionId, userId },
      include: { raceResult: true },
    })
    if (!session) return null

    return {
      id: session.id,
      userId: session.userId,
      clientSessionId: session.clientSessionId,
      mode: session.mode,
      passageId: session.passageId,
      passageVersion: session.passageVersion,
      duration: session.duration,
      grossWpm: session.grossWpm,
      correctWpm: session.correctWpm,
      netWpm: session.netWpm,
      accuracy: session.accuracy,
      consistency: session.consistency,
      metrics: session.metrics as Record<string, unknown>,
      completedAt: session.completedAt,
      raceResult: session.raceResult
        ? {
            id: session.raceResult.id,
            typingSessionId: session.raceResult.typingSessionId,
            raceType: session.raceResult.raceType,
            difficulty: session.raceResult.difficulty,
            finishPosition: session.raceResult.finishPosition,
            participantCount: session.raceResult.participantCount,
            completionTime: session.raceResult.completionTime,
            verificationStatus: session.raceResult.verificationStatus,
            createdAt: session.raceResult.createdAt,
          }
        : null,
    }
  }

  async deleteTypingSession(sessionId: string, userId: string): Promise<boolean> {
    const res = await prisma.typingSession.deleteMany({
      where: { id: sessionId, userId },
    })
    return res.count > 0
  }

  // ── Personal Records ───────────────────────────────────────────────────────

  async updatePersonalRecord(
    userId: string,
    compatibilityKey: string,
    metricType: string,
    metricValue: number,
  ): Promise<PersonalRecordEntity | null> {
    const existing = await prisma.personalRecord.findUnique({
      where: {
        userId_compatibilityKey_metricType: {
          userId,
          compatibilityKey,
          metricType,
        },
      },
    })

    if (existing) {
      if (metricValue > existing.metricValue) {
        const updated = await prisma.personalRecord.update({
          where: { id: existing.id },
          data: { metricValue, achievedAt: new Date() },
        })
        return {
          id: updated.id,
          userId: updated.userId,
          compatibilityKey: updated.compatibilityKey,
          metricType: updated.metricType,
          metricValue: updated.metricValue,
          achievedAt: updated.achievedAt,
        }
      }
      return {
        id: existing.id,
        userId: existing.userId,
        compatibilityKey: existing.compatibilityKey,
        metricType: existing.metricType,
        metricValue: existing.metricValue,
        achievedAt: existing.achievedAt,
      }
    }

    const created = await prisma.personalRecord.create({
      data: {
        userId,
        compatibilityKey,
        metricType,
        metricValue,
      },
    })

    return {
      id: created.id,
      userId: created.userId,
      compatibilityKey: created.compatibilityKey,
      metricType: created.metricType,
      metricValue: created.metricValue,
      achievedAt: created.achievedAt,
    }
  }

  async getPersonalRecords(userId: string): Promise<PersonalRecordEntity[]> {
    const records = await prisma.personalRecord.findMany({
      where: { userId },
    })
    return records.map((r) => ({
      id: r.id,
      userId: r.userId,
      compatibilityKey: r.compatibilityKey,
      metricType: r.metricType,
      metricValue: r.metricValue,
      achievedAt: r.achievedAt,
    }))
  }

  // ── Social Infrastructure ──────────────────────────────────────────────────

  async sendFriendRequest(senderId: string, receiverId: string): Promise<FriendRequestRecord> {
    if (senderId === receiverId) {
      throw new Error('You cannot send a friend request to yourself.')
    }

    const receiver = await prisma.user.findUnique({ where: { id: receiverId } })
    if (!receiver || receiver.accountStatus !== 'ACTIVE') {
      throw new Error('Player not found.')
    }

    if ((await this.isBlocked(senderId, receiverId)) || (await this.isBlocked(receiverId, senderId))) {
      throw new Error('Unable to send friend request to this user.')
    }

    const canonicalUserPair = getCanonicalPair(senderId, receiverId)
    const existingFriendship = await prisma.friendship.findUnique({
      where: { canonicalUserPair },
    })
    if (existingFriendship) {
      throw new Error('You are already friends with this player.')
    }

    const existingPending = await prisma.friendRequest.findFirst({
      where: {
        OR: [
          { senderId, receiverId, status: 'PENDING' },
          { senderId: receiverId, receiverId: senderId, status: 'PENDING' },
        ],
      },
    })
    if (existingPending) {
      throw new Error('A friend request is already pending between these players.')
    }

    const existingSameDirection = await prisma.friendRequest.findUnique({
      where: {
        senderId_receiverId: { senderId, receiverId },
      },
    })

    const req = existingSameDirection
      ? await prisma.friendRequest.update({
          where: { id: existingSameDirection.id },
          data: {
            status: 'PENDING',
            createdAt: new Date(),
            respondedAt: null,
          },
        })
      : await prisma.friendRequest.create({
          data: {
            senderId,
            receiverId,
            status: 'PENDING',
          },
        })

    return {
      id: req.id,
      senderId: req.senderId,
      receiverId: req.receiverId,
      status: req.status,
      createdAt: req.createdAt,
      respondedAt: req.respondedAt,
    }
  }

  async respondFriendRequest(
    requestId: string,
    receiverId: string,
    action: 'accept' | 'decline',
  ): Promise<FriendRequestRecord> {
    return await prisma.$transaction(async (tx) => {
      const req = await tx.friendRequest.findUnique({ where: { id: requestId } })
      if (!req || req.receiverId !== receiverId || req.status !== 'PENDING') {
        throw new Error('Friend request not found or already processed.')
      }

      const updated = await tx.friendRequest.update({
        where: { id: requestId },
        data: {
          status: action === 'accept' ? 'ACCEPTED' : 'DECLINED',
          respondedAt: new Date(),
        },
      })

      if (action === 'accept') {
        const canonicalUserPair = getCanonicalPair(req.senderId, req.receiverId)
        await tx.friendship.create({
          data: {
            userAId: req.senderId,
            userBId: req.receiverId,
            canonicalUserPair,
          },
        })
      }

      return {
        id: updated.id,
        senderId: updated.senderId,
        receiverId: updated.receiverId,
        status: updated.status,
        createdAt: updated.createdAt,
        respondedAt: updated.respondedAt,
      }
    })
  }

  async cancelOutgoingRequest(requestId: string, senderId: string): Promise<boolean> {
    const res = await prisma.friendRequest.updateMany({
      where: { id: requestId, senderId, status: 'PENDING' },
      data: { status: 'CANCELLED', respondedAt: new Date() },
    })
    return res.count > 0
  }

  async listIncomingFriendRequests(
    receiverId: string,
  ): Promise<(FriendRequestRecord & { senderProfile: ProfileRecord | null })[]> {
    const requests = await prisma.friendRequest.findMany({
      where: { receiverId, status: 'PENDING' },
      include: {
        sender: {
          include: { profile: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return requests.map((fr) => ({
      id: fr.id,
      senderId: fr.senderId,
      receiverId: fr.receiverId,
      status: fr.status,
      createdAt: fr.createdAt,
      respondedAt: fr.respondedAt,
      senderProfile: fr.sender.profile
        ? {
            id: fr.sender.profile.id,
            userId: fr.sender.profile.userId,
            username: fr.sender.profile.username,
            displayName: fr.sender.profile.displayName,
            avatar: fr.sender.profile.avatar,
            bio: fr.sender.profile.bio,
            visibility: fr.sender.profile.visibility,
            createdAt: fr.sender.profile.createdAt,
            updatedAt: fr.sender.profile.updatedAt,
          }
        : null,
    }))
  }

  async listOutgoingFriendRequests(
    senderId: string,
  ): Promise<(FriendRequestRecord & { receiverProfile: ProfileRecord | null })[]> {
    const requests = await prisma.friendRequest.findMany({
      where: { senderId, status: 'PENDING' },
      include: {
        receiver: {
          include: { profile: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return requests.map((fr) => ({
      id: fr.id,
      senderId: fr.senderId,
      receiverId: fr.receiverId,
      status: fr.status,
      createdAt: fr.createdAt,
      respondedAt: fr.respondedAt,
      receiverProfile: fr.receiver.profile
        ? {
            id: fr.receiver.profile.id,
            userId: fr.receiver.profile.userId,
            username: fr.receiver.profile.username,
            displayName: fr.receiver.profile.displayName,
            avatar: fr.receiver.profile.avatar,
            bio: fr.receiver.profile.bio,
            visibility: fr.receiver.profile.visibility,
            createdAt: fr.receiver.profile.createdAt,
            updatedAt: fr.receiver.profile.updatedAt,
          }
        : null,
    }))
  }

  async listFriends(userId: string): Promise<ProfileRecord[]> {
    const friendships = await prisma.friendship.findMany({
      where: { OR: [{ userAId: userId }, { userBId: userId }] },
    })

    const friendUserIds = friendships.map((f) => (f.userAId === userId ? f.userBId : f.userAId))
    if (friendUserIds.length === 0) return []

    const profiles = await prisma.profile.findMany({
      where: { userId: { in: friendUserIds } },
    })

    return profiles.map((p) => ({
      id: p.id,
      userId: p.userId,
      username: p.username,
      displayName: p.displayName,
      avatar: p.avatar,
      bio: p.bio,
      visibility: p.visibility,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    }))
  }

  async removeFriend(userId: string, targetUserId: string): Promise<boolean> {
    const canonicalUserPair = getCanonicalPair(userId, targetUserId)
    const res = await prisma.friendship.deleteMany({
      where: { canonicalUserPair },
    })
    return res.count > 0
  }

  async blockUser(blockerId: string, blockedUserId: string): Promise<BlockedUserRecord> {
    if (blockerId === blockedUserId) {
      throw new Error('You cannot block yourself.')
    }

    return await prisma.$transaction(async (tx) => {
      // Remove friendship if any
      const canonicalUserPair = getCanonicalPair(blockerId, blockedUserId)
      await tx.friendship.deleteMany({ where: { canonicalUserPair } })

      // Cancel pending friend requests
      await tx.friendRequest.updateMany({
        where: {
          OR: [
            { senderId: blockerId, receiverId: blockedUserId, status: 'PENDING' },
            { senderId: blockedUserId, receiverId: blockerId, status: 'PENDING' },
          ],
        },
        data: { status: 'CANCELLED', respondedAt: new Date() },
      })

      const block = await tx.blockedUser.upsert({
        where: { blockerId_blockedUserId: { blockerId, blockedUserId } },
        create: { blockerId, blockedUserId },
        update: {},
      })

      return {
        id: block.id,
        blockerId: block.blockerId,
        blockedUserId: block.blockedUserId,
        createdAt: block.createdAt,
      }
    })
  }

  async unblockUser(blockerId: string, blockedUserId: string): Promise<boolean> {
    const res = await prisma.blockedUser.deleteMany({
      where: { blockerId, blockedUserId },
    })
    return res.count > 0
  }

  async isBlocked(blockerId: string, targetId: string): Promise<boolean> {
    const block = await prisma.blockedUser.findFirst({
      where: { blockerId, blockedUserId: targetId },
    })
    return Boolean(block)
  }

  async listBlockedUsers(blockerId: string): Promise<ProfileRecord[]> {
    const blocks = await prisma.blockedUser.findMany({
      where: { blockerId },
      include: {
        blockedUser: {
          include: { profile: true },
        },
      },
    })

    return blocks
      .filter((b) => b.blockedUser.profile !== null)
      .map((b) => {
        const p = b.blockedUser.profile!
        return {
          id: p.id,
          userId: p.userId,
          username: p.username,
          displayName: p.displayName,
          avatar: p.avatar,
          bio: p.bio,
          visibility: p.visibility,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
        }
      })
  }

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

    return await prisma.$transaction(async (tx) => {
      // 1. Check idempotency
      const existing = await tx.multiplayerRace.findUnique({
        where: { id: raceId },
        include: { participants: true },
      })
      if (existing) {
        return {
          race: {
            ...existing,
            persistenceStatus: existing.persistenceStatus as RacePersistenceStatusEnum,
            raceType: existing.raceType as any,
          },
          participants: existing.participants.map((p) => ({
            ...p,
            integrityStatus: p.integrityStatus as any,
            cheatFlags: p.cheatFlags as any[],
          })),
        }
      }

      // 2. Create MultiplayerRace
      const race = await tx.multiplayerRace.create({
        data: {
          id: raceId,
          roomId: raceData.roomId ?? null,
          raceType: raceData.raceType,
          passageId: raceData.passageId,
          passageTitle: raceData.passageTitle,
          passageAuthor: raceData.passageAuthor,
          passageLength: raceData.passageLength,
          passageWordCount: raceData.passageWordCount,
          passageText: raceData.passageText,
          totalParticipants: raceData.totalParticipants,
          finishedCount: raceData.finishedCount,
          durationMs: raceData.durationMs,
          startedAt: raceData.startedAt,
          persistenceStatus: raceData.persistenceStatus ?? 'SAVED',
          persistenceError: raceData.persistenceError ?? null,
          retryCount: raceData.retryCount ?? 0,
        },
      })

      // 3. Create participants
      const savedParticipants: MultiplayerRaceParticipantRecord[] = []
      for (const p of participants) {
        const participant = await tx.multiplayerRaceParticipant.create({
          data: {
            raceId: race.id,
            userId: p.userId,
            username: p.username,
            displayName: p.displayName,
            avatar: p.avatar,
            vehicleId: p.vehicleId,
            rank: p.rank,
            finishTimeMs: p.finishTimeMs,
            grossWpm: p.grossWpm,
            correctWpm: p.correctWpm,
            netWpm: p.netWpm,
            accuracy: p.accuracy,
            totalInputs: p.totalInputs,
            correctInputs: p.correctInputs,
            incorrectInputs: p.incorrectInputs,
            corrections: p.corrections,
            isDNF: p.isDNF,
            disqualifiedReason: p.disqualifiedReason,
            integrityStatus: p.integrityStatus,
            cheatFlags: (p.cheatFlags as any) ?? [],
          },
        })

        // Eligible personal record update: only for verified, completed racers
        if (!p.isDNF && p.integrityStatus === 'SERVER_VALIDATED' && p.correctWpm > 0) {
          const compatKey = `multiplayer:${race.passageLength}`
          const existingPr = await tx.personalRecord.findUnique({
            where: {
              userId_compatibilityKey_metricType: {
                userId: p.userId,
                compatibilityKey: compatKey,
                metricType: 'correctWpm',
              },
            },
          })
          if (!existingPr || p.correctWpm > existingPr.metricValue) {
            await tx.personalRecord.upsert({
              where: {
                userId_compatibilityKey_metricType: {
                  userId: p.userId,
                  compatibilityKey: compatKey,
                  metricType: 'correctWpm',
                },
              },
              create: {
                userId: p.userId,
                compatibilityKey: compatKey,
                metricType: 'correctWpm',
                metricValue: p.correctWpm,
              },
              update: {
                metricValue: p.correctWpm,
                achievedAt: new Date(),
              },
            })
          }
        }

        savedParticipants.push({
          ...participant,
          integrityStatus: participant.integrityStatus as any,
          cheatFlags: participant.cheatFlags as any[],
        })
      }

      return {
        race: {
          ...race,
          persistenceStatus: race.persistenceStatus as RacePersistenceStatusEnum,
          raceType: race.raceType as any,
        },
        participants: savedParticipants,
      }
    }, { maxWait: 15000, timeout: 30000 })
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
    const total = await prisma.multiplayerRaceParticipant.count({
      where: { userId },
    })

    const participants = await prisma.multiplayerRaceParticipant.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip: options?.offset ?? 0,
      take: options?.limit ?? 10,
      include: {
        race: {
          include: {
            _count: { select: { participants: true } },
          },
        },
      },
    })

    const items = participants.map((p) => ({
      race: {
        id: p.race.id,
        roomId: p.race.roomId,
        raceType: p.race.raceType as any,
        passageId: p.race.passageId,
        passageTitle: p.race.passageTitle,
        passageAuthor: p.race.passageAuthor,
        passageLength: p.race.passageLength,
        passageWordCount: p.race.passageWordCount,
        passageText: p.race.passageText,
        totalParticipants: p.race.totalParticipants,
        finishedCount: p.race.finishedCount,
        durationMs: p.race.durationMs,
        startedAt: p.race.startedAt,
        completedAt: p.race.completedAt,
        persistenceStatus: p.race.persistenceStatus as RacePersistenceStatusEnum,
        persistenceError: p.race.persistenceError,
        retryCount: p.race.retryCount,
      },
      participant: {
        id: p.id,
        raceId: p.raceId,
        userId: p.userId,
        username: p.username,
        displayName: p.displayName,
        avatar: p.avatar,
        vehicleId: p.vehicleId,
        rank: p.rank,
        finishTimeMs: p.finishTimeMs,
        grossWpm: p.grossWpm,
        correctWpm: p.correctWpm,
        netWpm: p.netWpm,
        accuracy: p.accuracy,
        totalInputs: p.totalInputs,
        correctInputs: p.correctInputs,
        incorrectInputs: p.incorrectInputs,
        corrections: p.corrections,
        isDNF: p.isDNF,
        disqualifiedReason: p.disqualifiedReason,
        integrityStatus: p.integrityStatus as any,
        cheatFlags: p.cheatFlags as any[],
        createdAt: p.createdAt,
      },
      participantsCount: p.race._count.participants,
    }))

    return { items, total }
  }

  async getMultiplayerRaceDetail(
    raceId: string,
  ): Promise<{ race: MultiplayerRaceRecord; participants: MultiplayerRaceParticipantRecord[] } | null> {
    const race = await prisma.multiplayerRace.findUnique({
      where: { id: raceId },
      include: {
        participants: {
          orderBy: { rank: 'asc' },
        },
      },
    })
    if (!race) return null

    return {
      race: {
        id: race.id,
        roomId: race.roomId,
        raceType: race.raceType as any,
        passageId: race.passageId,
        passageTitle: race.passageTitle,
        passageAuthor: race.passageAuthor,
        passageLength: race.passageLength,
        passageWordCount: race.passageWordCount,
        passageText: race.passageText,
        totalParticipants: race.totalParticipants,
        finishedCount: race.finishedCount,
        durationMs: race.durationMs,
        startedAt: race.startedAt,
        completedAt: race.completedAt,
        persistenceStatus: race.persistenceStatus as RacePersistenceStatusEnum,
        persistenceError: race.persistenceError,
        retryCount: race.retryCount,
      },
      participants: race.participants.map((p) => ({
        id: p.id,
        raceId: p.raceId,
        userId: p.userId,
        username: p.username,
        displayName: p.displayName,
        avatar: p.avatar,
        vehicleId: p.vehicleId,
        rank: p.rank,
        finishTimeMs: p.finishTimeMs,
        grossWpm: p.grossWpm,
        correctWpm: p.correctWpm,
        netWpm: p.netWpm,
        accuracy: p.accuracy,
        totalInputs: p.totalInputs,
        correctInputs: p.correctInputs,
        incorrectInputs: p.incorrectInputs,
        corrections: p.corrections,
        isDNF: p.isDNF,
        disqualifiedReason: p.disqualifiedReason,
        integrityStatus: p.integrityStatus as any,
        cheatFlags: p.cheatFlags as any[],
        createdAt: p.createdAt,
      })),
    }
  }

  async updateMultiplayerRacePersistenceStatus(
    raceId: string,
    status: RacePersistenceStatusEnum,
    error?: string | null,
    retryCount?: number,
  ): Promise<void> {
    await prisma.multiplayerRace.update({
      where: { id: raceId },
      data: {
        persistenceStatus: status,
        ...(error !== undefined ? { persistenceError: error } : {}),
        ...(retryCount !== undefined ? { retryCount } : {}),
      },
    })
  }

  // ── Guest Migration Idempotency ───────────────────────────────────────────

  async hasBatchBeenImported(userId: string, clientImportId: string): Promise<boolean> {
    const batch = await prisma.importBatch.findUnique({
      where: { userId_clientImportId: { userId, clientImportId } },
    })
    return Boolean(batch && batch.status === 'COMPLETED')
  }

  async recordImportBatch(userId: string, clientImportId: string, importedCount: number): Promise<ImportBatchRecord> {
    const batch = await prisma.importBatch.upsert({
      where: { userId_clientImportId: { userId, clientImportId } },
      create: {
        userId,
        clientImportId,
        importedCount,
        status: 'COMPLETED',
      },
      update: {
        importedCount,
        status: 'COMPLETED',
      },
    })
    return {
      id: batch.id,
      userId: batch.userId,
      clientImportId: batch.clientImportId,
      status: batch.status,
      importedCount: batch.importedCount,
      createdAt: batch.createdAt,
    }
  }
}
