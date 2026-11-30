/**
 * Wordpace Competitive Service (Phase 8)
 *
 * Manages player competitive profiles, rating updates, rating history,
 * and high-performance leaderboard queries.
 */

import { prisma } from '../../db/prisma.js';
import {
  calculateRaceRatingUpdates,
  getDivisionForRating,
  INITIAL_RATING,
  PROVISIONAL_RACES_COUNT,
  type CompetitiveDivision,
  type ParticipantRatingInput,
} from './ratingEngine.js';

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  displayName: string;
  avatar: string;
  level: number;
  rating: number;
  division: CompetitiveDivision;
  rankedRacesCount: number;
  rankedVictories: number;
  rankedPodiums: number;
  winRate: number;
  topSpeedWpm?: number;
  winStreak: number;
}

export async function getOrCreateCompetitiveProfile(userId: string) {
  const profile = await prisma.competitiveProfile.upsert({
    where: { userId },
    create: {
      userId,
      rating: INITIAL_RATING,
      provisionalMatchesRemaining: PROVISIONAL_RACES_COUNT,
      rankedRacesCount: 0,
      rankedVictories: 0,
      rankedPodiums: 0,
      peakRating: INITIAL_RATING,
      division: getDivisionForRating(INITIAL_RATING),
      winStreak: 0,
      bestWinStreak: 0,
    },
    update: {},
  });

  return profile;
}

export interface RaceFinisherInput {
  userId: string;
  rank: number;
  isDNF: boolean;
  netWpm: number;
  accuracy: number;
}

/**
 * Authoritatively process competitive rating changes for a finished ranked race.
 * Idempotent: if raceId was already processed, returns existing records.
 */
export async function updateRatingsForRace(raceId: string, participants: RaceFinisherInput[]) {
  if (!participants.length) return [];

  // Check if already processed
  const existingRecords = await prisma.competitiveRatingHistory.findMany({
    where: { raceId },
  });

  if (existingRecords.length > 0) {
    return existingRecords;
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Fetch valid registered users in the database
    const userIds = participants.map((p) => p.userId);
    const existingUsers = await tx.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true },
    });
    const validUserSet = new Set(existingUsers.map((u) => u.id));
    const validParticipants = participants.filter((p) => validUserSet.has(p.userId));

    if (validParticipants.length <= 1) {
      return [];
    }

    // 2. Fetch or create competitive profiles for all valid participants
    const validUserIds = validParticipants.map((p) => p.userId);
    const existingProfiles = await tx.competitiveProfile.findMany({
      where: { userId: { in: validUserIds } },
    });

    const profileMap = new Map(existingProfiles.map((p) => [p.userId, p]));

    for (const p of validParticipants) {
      if (!profileMap.has(p.userId)) {
        const created = await tx.competitiveProfile.create({
          data: {
            userId: p.userId,
            rating: INITIAL_RATING,
            provisionalMatchesRemaining: PROVISIONAL_RACES_COUNT,
            rankedRacesCount: 0,
            rankedVictories: 0,
            rankedPodiums: 0,
            peakRating: INITIAL_RATING,
            division: getDivisionForRating(INITIAL_RATING),
            winStreak: 0,
            bestWinStreak: 0,
          },
        });
        profileMap.set(p.userId, created);
      }
    }

    // 3. Prepare rating inputs
    const ratingInputs: ParticipantRatingInput[] = validParticipants.map((p) => {
      const prof = profileMap.get(p.userId)!;
      return {
        userId: p.userId,
        currentRating: prof.rating,
        provisionalMatchesRemaining: prof.provisionalMatchesRemaining,
        rank: p.rank,
        isDNF: p.isDNF,
      };
    });

    // 4. Compute new ratings
    const ratingOutputs = calculateRaceRatingUpdates(ratingInputs);

    // 5. Update each profile and create history records
    const historyEntries = [];

    for (const out of ratingOutputs) {
      const currentProf = profileMap.get(out.userId)!;
      const isWinner = out.placementRank === 1 && !validParticipants.find((p) => p.userId === out.userId)?.isDNF;
      const isPodium = out.placementRank <= 3 && !validParticipants.find((p) => p.userId === out.userId)?.isDNF;
      const newWinStreak = isWinner ? currentProf.winStreak + 1 : 0;
      const bestWinStreak = Math.max(currentProf.bestWinStreak, newWinStreak);
      const newPeak = Math.max(currentProf.peakRating, out.postRating);

      await tx.competitiveProfile.update({
        where: { userId: out.userId },
        data: {
          rating: out.postRating,
          division: out.division,
          provisionalMatchesRemaining: out.provisionalMatchesRemaining,
          rankedRacesCount: { increment: 1 },
          rankedVictories: { increment: isWinner ? 1 : 0 },
          rankedPodiums: { increment: isPodium ? 1 : 0 },
          peakRating: newPeak,
          winStreak: newWinStreak,
          bestWinStreak,
        },
      });

      const history = await tx.competitiveRatingHistory.create({
        data: {
          userId: out.userId,
          raceId,
          preRating: out.preRating,
          postRating: out.postRating,
          ratingDelta: out.ratingDelta,
          placementRank: out.placementRank,
          opponentsCount: out.opponentsCount,
          performanceScore: validParticipants.find((p) => p.userId === out.userId)?.netWpm || 0,
        },
      });

      historyEntries.push(history);
    }

    return historyEntries;
  }, { maxWait: 10000, timeout: 20000 });
}

/**
 * Fetch paginated competitive rating history for a specific user.
 */
export async function getUserRatingHistory(userId: string, limit = 20, offset = 0) {
  const boundedLimit = Math.min(Math.max(1, limit), 100);
  const boundedOffset = Math.max(0, offset);

  const [history, total] = await Promise.all([
    prisma.competitiveRatingHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: boundedLimit,
      skip: boundedOffset,
    }),
    prisma.competitiveRatingHistory.count({ where: { userId } }),
  ]);

  return { history, total, limit: boundedLimit, offset: boundedOffset };
}

/**
 * Leaderboard: Ranked by Rating
 * Only players with at least 1 completed ranked race are eligible to appear on the leaderboard.
 * Unranked accounts (0 ranked races) are excluded from competitive standings.
 */
export async function getRatingLeaderboard(limit = 50, offset = 0): Promise<{ entries: LeaderboardEntry[]; total: number }> {
  const boundedLimit = Math.min(Math.max(1, limit), 100);
  const boundedOffset = Math.max(0, offset);

  const [profiles, total] = await Promise.all([
    prisma.competitiveProfile.findMany({
      where: {
        rankedRacesCount: { gt: 0 },
      },
      orderBy: [
        { rating: 'desc' },
        { rankedVictories: 'desc' },
        { rankedRacesCount: 'desc' },
      ],
      take: boundedLimit,
      skip: boundedOffset,
      include: {
        user: {
          select: {
            profile: {
              select: {
                username: true,
                displayName: true,
                avatar: true,
              },
            },
            progression: {
              select: {
                level: true,
              },
            },
          },
        },
      },
    }),
    prisma.competitiveProfile.count({
      where: {
        rankedRacesCount: { gt: 0 },
      },
    }),
  ]);

  const entries: LeaderboardEntry[] = profiles.map((p, idx) => {
    const winRate = p.rankedRacesCount > 0 ? Math.round((p.rankedVictories / p.rankedRacesCount) * 1000) / 10 : 0;
    return {
      rank: boundedOffset + idx + 1,
      userId: p.userId,
      username: p.user.profile?.username || 'Racer',
      displayName: p.user.profile?.displayName || 'Anonymous Racer',
      avatar: p.user.profile?.avatar || 'avatar-cyber-lime',
      level: p.user.progression?.level || 1,
      rating: p.rating,
      division: p.division as CompetitiveDivision,
      rankedRacesCount: p.rankedRacesCount,
      rankedVictories: p.rankedVictories,
      rankedPodiums: p.rankedPodiums,
      winRate,
      winStreak: p.winStreak,
    };
  });

  return { entries, total };
}

/**
 * Leaderboard: Highest Verified Speed in Multiplayer
 */
export async function getSpeedLeaderboard(limit = 50, offset = 0): Promise<{ entries: LeaderboardEntry[]; total: number }> {
  const boundedLimit = Math.min(Math.max(1, limit), 100);
  const boundedOffset = Math.max(0, offset);

  // Group by user, get max correctWpm
  const speeds = await prisma.multiplayerRaceParticipant.groupBy({
    by: ['userId'],
    where: {
      integrityStatus: 'SERVER_VALIDATED',
      isDNF: false,
    },
    _max: {
      correctWpm: true,
    },
    orderBy: {
      _max: {
        correctWpm: 'desc',
      },
    },
    take: boundedLimit,
    skip: boundedOffset,
  });

  const totalUsers = await prisma.multiplayerRaceParticipant.groupBy({
    by: ['userId'],
    where: {
      integrityStatus: 'SERVER_VALIDATED',
      isDNF: false,
    },
  });

  const userIds = speeds.map((s) => s.userId);
  const userDetails = await prisma.user.findMany({
    where: { id: { in: userIds } },
    include: {
      profile: true,
      progression: true,
      competitiveProfile: true,
    },
  });

  const userMap = new Map(userDetails.map((u) => [u.id, u]));

  const entries: LeaderboardEntry[] = speeds.map((s, idx) => {
    const u = userMap.get(s.userId);
    const cp = u?.competitiveProfile;
    const winRate = cp && cp.rankedRacesCount > 0 ? Math.round((cp.rankedVictories / cp.rankedRacesCount) * 1000) / 10 : 0;

    return {
      rank: boundedOffset + idx + 1,
      userId: s.userId,
      username: u?.profile?.username || 'Racer',
      displayName: u?.profile?.displayName || 'Anonymous Racer',
      avatar: u?.profile?.avatar || 'avatar-cyber-lime',
      level: u?.progression?.level || 1,
      rating: cp?.rating || INITIAL_RATING,
      division: (cp?.division as CompetitiveDivision) || 'GOLD',
      rankedRacesCount: cp?.rankedRacesCount || 0,
      rankedVictories: cp?.rankedVictories || 0,
      rankedPodiums: cp?.rankedPodiums || 0,
      winRate,
      topSpeedWpm: Math.round((s._max.correctWpm || 0) * 10) / 10,
      winStreak: cp?.winStreak || 0,
    };
  });

  return { entries, total: totalUsers.length };
}

/**
 * Leaderboard: Most Victories
 * Only players with at least 1 victory are eligible.
 */
export async function getVictoriesLeaderboard(limit = 50, offset = 0): Promise<{ entries: LeaderboardEntry[]; total: number }> {
  const boundedLimit = Math.min(Math.max(1, limit), 100);
  const boundedOffset = Math.max(0, offset);

  const [profiles, total] = await Promise.all([
    prisma.competitiveProfile.findMany({
      where: {
        rankedVictories: { gt: 0 },
      },
      orderBy: [
        { rankedVictories: 'desc' },
        { rating: 'desc' },
      ],
      take: boundedLimit,
      skip: boundedOffset,
      include: {
        user: {
          select: {
            profile: {
              select: {
                username: true,
                displayName: true,
                avatar: true,
              },
            },
            progression: {
              select: {
                level: true,
              },
            },
          },
        },
      },
    }),
    prisma.competitiveProfile.count({
      where: {
        rankedVictories: { gt: 0 },
      },
    }),
  ]);

  const entries: LeaderboardEntry[] = profiles.map((p, idx) => {
    const winRate = p.rankedRacesCount > 0 ? Math.round((p.rankedVictories / p.rankedRacesCount) * 1000) / 10 : 0;
    return {
      rank: boundedOffset + idx + 1,
      userId: p.userId,
      username: p.user.profile?.username || 'Racer',
      displayName: p.user.profile?.displayName || 'Anonymous Racer',
      avatar: p.user.profile?.avatar || 'avatar-cyber-lime',
      level: p.user.progression?.level || 1,
      rating: p.rating,
      division: p.division as CompetitiveDivision,
      rankedRacesCount: p.rankedRacesCount,
      rankedVictories: p.rankedVictories,
      rankedPodiums: p.rankedPodiums,
      winRate,
      winStreak: p.winStreak,
    };
  });

  return { entries, total };
}

/**
 * Leaderboard: Friends Ranking
 */
export async function getFriendsLeaderboard(userId: string, limit = 50, offset = 0): Promise<{ entries: LeaderboardEntry[]; total: number }> {
  const boundedLimit = Math.min(Math.max(1, limit), 100);
  const boundedOffset = Math.max(0, offset);

  // Find accepted friendships
  const friendships = await prisma.friendRequest.findMany({
    where: {
      status: 'ACCEPTED',
      OR: [{ senderId: userId }, { receiverId: userId }],
    },
    select: {
      senderId: true,
      receiverId: true,
    },
  });

  const friendIds = new Set<string>([userId]);
  for (const f of friendships) {
    friendIds.add(f.senderId === userId ? f.receiverId : f.senderId);
  }

  const idsArray = Array.from(friendIds);

  const [profiles, total] = await Promise.all([
    prisma.competitiveProfile.findMany({
      where: {
        userId: { in: idsArray },
        rankedRacesCount: { gt: 0 },
      },
      orderBy: [{ rating: 'desc' }, { rankedVictories: 'desc' }],
      take: boundedLimit,
      skip: boundedOffset,
      include: {
        user: {
          select: {
            profile: {
              select: {
                username: true,
                displayName: true,
                avatar: true,
              },
            },
            progression: {
              select: {
                level: true,
              },
            },
          },
        },
      },
    }),
    prisma.competitiveProfile.count({
      where: {
        userId: { in: idsArray },
        rankedRacesCount: { gt: 0 },
      },
    }),
  ]);

  const entries: LeaderboardEntry[] = profiles.map((p, idx) => {
    const winRate = p.rankedRacesCount > 0 ? Math.round((p.rankedVictories / p.rankedRacesCount) * 1000) / 10 : 0;
    return {
      rank: boundedOffset + idx + 1,
      userId: p.userId,
      username: p.user.profile?.username || 'Racer',
      displayName: p.user.profile?.displayName || 'Anonymous Racer',
      avatar: p.user.profile?.avatar || 'avatar-cyber-lime',
      level: p.user.progression?.level || 1,
      rating: p.rating,
      division: p.division as CompetitiveDivision,
      rankedRacesCount: p.rankedRacesCount,
      rankedVictories: p.rankedVictories,
      rankedPodiums: p.rankedPodiums,
      winRate,
      winStreak: p.winStreak,
    };
  });

  return { entries, total };
}
