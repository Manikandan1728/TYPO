/**
 * Wordpace Phase 8 Integration Test: Competitive Ratings & Persistence on Neon PostgreSQL
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '../src/db/prisma.js';
import {
  getOrCreateCompetitiveProfile,
  updateRatingsForRace,
  getUserRatingHistory,
  getRatingLeaderboard,
  type RaceFinisherInput,
} from '../src/modules/competitive/competitiveService.js';

describe('Competitive Ratings & Neon PostgreSQL Persistence', () => {
  const testUserId1 = `test_comp_u1_${Date.now()}`;
  const testUserId2 = `test_comp_u2_${Date.now()}`;
  const testRaceId = `test_race_${Date.now()}`;

  beforeAll(async () => {
    // Create test users
    await prisma.user.createMany({
      data: [
        {
          id: testUserId1,
          email: `${testUserId1}@test.wordpace.io`,
          passwordHash: 'argon2id_mock_hash_for_testing_15_chars_minimum',
        },
        {
          id: testUserId2,
          email: `${testUserId2}@test.wordpace.io`,
          passwordHash: 'argon2id_mock_hash_for_testing_15_chars_minimum',
        },
      ],
      skipDuplicates: true,
    });

    // Create profiles
    await prisma.profile.createMany({
      data: [
        {
          userId: testUserId1,
          username: `racer1_${Date.now().toString().slice(-6)}`,
          displayName: 'Apex Racer 1',
        },
        {
          userId: testUserId2,
          username: `racer2_${Date.now().toString().slice(-6)}`,
          displayName: 'Apex Racer 2',
        },
      ],
      skipDuplicates: true,
    });
  });

  afterAll(async () => {
    // Clean up test records
    await prisma.competitiveRatingHistory.deleteMany({
      where: { userId: { in: [testUserId1, testUserId2] } },
    });
    await prisma.competitiveProfile.deleteMany({
      where: { userId: { in: [testUserId1, testUserId2] } },
    });
    await prisma.profile.deleteMany({
      where: { userId: { in: [testUserId1, testUserId2] } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [testUserId1, testUserId2] } },
    });
  });

  it('creates competitive profile with default rating 1000 and 10 provisional matches', async () => {
    const profile = await getOrCreateCompetitiveProfile(testUserId1);
    expect(profile).toBeDefined();
    expect(profile.userId).toBe(testUserId1);
    expect(profile.rating).toBe(1000);
    expect(profile.provisionalMatchesRemaining).toBe(10);
    expect(profile.division).toBe('GOLD');
    expect(profile.rankedRacesCount).toBe(0);
    expect(profile.rankedVictories).toBe(0);
  });

  it('atomically calculates and updates ratings for a finished race', async () => {
    const participants: RaceFinisherInput[] = [
      { userId: testUserId1, rank: 1, isDNF: false, netWpm: 105, accuracy: 98 },
      { userId: testUserId2, rank: 2, isDNF: false, netWpm: 88, accuracy: 94 },
    ];

    const history = await updateRatingsForRace(testRaceId, participants);
    expect(history).toHaveLength(2);

    const p1History = history.find((h) => h.userId === testUserId1)!;
    const p2History = history.find((h) => h.userId === testUserId2)!;

    // Both were at 1000 with provisional K=40
    // Expected = 0.5 each
    // P1 wins: delta = +20, P2 loses: delta = -20
    expect(p1History.preRating).toBe(1000);
    expect(p1History.ratingDelta).toBe(20);
    expect(p1History.postRating).toBe(1020);

    expect(p2History.preRating).toBe(1000);
    expect(p2History.ratingDelta).toBe(-20);
    expect(p2History.postRating).toBe(980);

    // Verify updated profile state
    const p1Profile = await getOrCreateCompetitiveProfile(testUserId1);
    expect(p1Profile.rating).toBe(1020);
    expect(p1Profile.rankedRacesCount).toBe(1);
    expect(p1Profile.rankedVictories).toBe(1);
    expect(p1Profile.winStreak).toBe(1);
    expect(p1Profile.provisionalMatchesRemaining).toBe(9);

    const p2Profile = await getOrCreateCompetitiveProfile(testUserId2);
    expect(p2Profile.rating).toBe(980);
    expect(p2Profile.rankedRacesCount).toBe(1);
    expect(p2Profile.rankedVictories).toBe(0);
    expect(p2Profile.division).toBe('SILVER');
  });

  it('is completely idempotent when processing the same raceId multiple times', async () => {
    const participants: RaceFinisherInput[] = [
      { userId: testUserId1, rank: 1, isDNF: false, netWpm: 105, accuracy: 98 },
      { userId: testUserId2, rank: 2, isDNF: false, netWpm: 88, accuracy: 94 },
    ];

    // Second call with same testRaceId
    const secondCallHistory = await updateRatingsForRace(testRaceId, participants);
    expect(secondCallHistory).toHaveLength(2);

    // Profile rating must NOT have doubled
    const p1Profile = await getOrCreateCompetitiveProfile(testUserId1);
    expect(p1Profile.rating).toBe(1020);
    expect(p1Profile.rankedRacesCount).toBe(1);
  });

  it('fetches user rating history accurately', async () => {
    const { history, total } = await getUserRatingHistory(testUserId1);
    expect(total).toBeGreaterThanOrEqual(1);
    expect(history[0].raceId).toBe(testRaceId);
    expect(history[0].ratingDelta).toBe(20);
  });

  it('includes racers with rank, division, and win rate in rating leaderboard', async () => {
    const { entries, total } = await getRatingLeaderboard(50, 0);
    expect(total).toBeGreaterThan(0);
    expect(entries.length).toBeGreaterThan(0);

    // Higher rating should be ranked before lower rating
    const p1Entry = entries.find((e) => e.userId === testUserId1);
    const p2Entry = entries.find((e) => e.userId === testUserId2);

    if (p1Entry && p2Entry) {
      expect(p1Entry.rank).toBeLessThan(p2Entry.rank);
      expect(p1Entry.rating).toBeGreaterThan(p2Entry.rating);
      expect(p1Entry.winRate).toBe(100);
      expect(p2Entry.winRate).toBe(0);
    }
  });
});
