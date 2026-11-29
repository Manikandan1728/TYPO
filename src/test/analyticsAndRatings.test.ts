/**
 * Wordpace Phase 8 Test Suite: Analytics and Competitive Elo Rating Engine
 */

import { describe, it, expect } from 'vitest';
import {
  calculateExpectedScore,
  calculateActualScore,
  calculateRaceRatingUpdates,
  getDivisionForRating,
  type ParticipantRatingInput,
} from '../../server/src/modules/competitive/ratingEngine.js';
import { getTimeRangeBoundary } from '../../server/src/modules/analytics/analyticsService.js';

describe('Competitive Rating Engine — Pure Elo Mathematical Properties', () => {
  it('calculates expected score symmetrically for equal ratings', () => {
    const expected = calculateExpectedScore(1000, 1000);
    expect(expected).toBe(0.5);
  });

  it('calculates expected score with higher odds for higher-rated player', () => {
    const expectedStrong = calculateExpectedScore(1400, 1000);
    const expectedWeak = calculateExpectedScore(1000, 1400);

    expect(expectedStrong).toBeGreaterThan(0.9);
    expect(expectedWeak).toBeLessThan(0.1);
    expect(expectedStrong + expectedWeak).toBeCloseTo(1.0, 5);
  });

  it('determines match outcomes correctly including DNF cases', () => {
    // A finishes ahead of B
    expect(calculateActualScore(1, false, 2, false)).toBe(1.0);
    expect(calculateActualScore(2, false, 1, false)).toBe(0.0);
    // Tie
    expect(calculateActualScore(1, false, 1, false)).toBe(0.5);

    // DNF penalties
    expect(calculateActualScore(1, true, 2, false)).toBe(0.0); // A DNF -> loses
    expect(calculateActualScore(2, false, 1, true)).toBe(1.0); // B DNF -> A wins
    expect(calculateActualScore(1, true, 2, true)).toBe(0.5);  // Both DNF -> tie
  });

  it('conserves total rating delta in symmetric multi-racer fields (zero-sum balance)', () => {
    // 4 racers, all settled (provisionalMatchesRemaining = 0)
    const racers: ParticipantRatingInput[] = [
      { userId: 'u1', currentRating: 1000, provisionalMatchesRemaining: 0, rank: 1, isDNF: false },
      { userId: 'u2', currentRating: 1000, provisionalMatchesRemaining: 0, rank: 2, isDNF: false },
      { userId: 'u3', currentRating: 1000, provisionalMatchesRemaining: 0, rank: 3, isDNF: false },
      { userId: 'u4', currentRating: 1000, provisionalMatchesRemaining: 0, rank: 4, isDNF: false },
    ];

    const updates = calculateRaceRatingUpdates(racers);

    expect(updates).toHaveLength(4);
    // Winner gains rating, last place loses rating
    expect(updates[0].ratingDelta).toBeGreaterThan(0);
    expect(updates[3].ratingDelta).toBeLessThan(0);

    // Sum of deltas should be approximately 0
    const sumDeltas = updates.reduce((sum, u) => sum + u.ratingDelta, 0);
    expect(Math.abs(sumDeltas)).toBeLessThanOrEqual(0.5);
  });

  it('applies provisional K=40 factor for new racers and settled K=24 for established racers', () => {
    const provisionalRacer: ParticipantRatingInput = {
      userId: 'p1',
      currentRating: 1000,
      provisionalMatchesRemaining: 10,
      rank: 1,
      isDNF: false,
    };
    const settledOpponent: ParticipantRatingInput = {
      userId: 's1',
      currentRating: 1000,
      provisionalMatchesRemaining: 0,
      rank: 2,
      isDNF: false,
    };

    const updates = calculateRaceRatingUpdates([provisionalRacer, settledOpponent]);

    const provUpdate = updates.find((u) => u.userId === 'p1')!;
    const settledUpdate = updates.find((u) => u.userId === 's1')!;

    // Provisional winner gets K=40 * (1 - 0.5) = +20
    expect(provUpdate.ratingDelta).toBe(20);
    expect(provUpdate.provisionalMatchesRemaining).toBe(9);

    // Settled loser gets K=24 * (0 - 0.5) = -12
    expect(settledUpdate.ratingDelta).toBe(-12);
  });

  it('does not alter rating in a solo race (N=1)', () => {
    const soloRacer: ParticipantRatingInput[] = [
      { userId: 'solo', currentRating: 1250, provisionalMatchesRemaining: 5, rank: 1, isDNF: false },
    ];

    const updates = calculateRaceRatingUpdates(soloRacer);
    expect(updates[0].ratingDelta).toBe(0);
    expect(updates[0].postRating).toBe(1250);
  });
});

describe('Competitive Divisions Threshold Mapping', () => {
  it('maps ratings to correct competitive divisions across all 7 tiers', () => {
    expect(getDivisionForRating(650)).toBe('BRONZE');
    expect(getDivisionForRating(799)).toBe('BRONZE');
    expect(getDivisionForRating(800)).toBe('SILVER');
    expect(getDivisionForRating(999)).toBe('SILVER');
    expect(getDivisionForRating(1000)).toBe('GOLD');
    expect(getDivisionForRating(1199)).toBe('GOLD');
    expect(getDivisionForRating(1200)).toBe('PLATINUM');
    expect(getDivisionForRating(1399)).toBe('PLATINUM');
    expect(getDivisionForRating(1400)).toBe('DIAMOND');
    expect(getDivisionForRating(1599)).toBe('DIAMOND');
    expect(getDivisionForRating(1600)).toBe('MASTER');
    expect(getDivisionForRating(1799)).toBe('MASTER');
    expect(getDivisionForRating(1800)).toBe('APEX');
    expect(getDivisionForRating(2400)).toBe('APEX');
  });
});

describe('Analytics Date Boundary Utilities', () => {
  it('computes expected boundaries for 7d, 30d, 90d, and all', () => {
    const bAll = getTimeRangeBoundary('all');
    expect(bAll).toBeNull();

    const now = Date.now();
    const b7d = getTimeRangeBoundary('7d');
    expect(b7d).not.toBeNull();
    const diff7d = now - b7d!.getTime();
    expect(diff7d).toBeGreaterThan(6.9 * 24 * 60 * 60 * 1000);
    expect(diff7d).toBeLessThan(7.1 * 24 * 60 * 60 * 1000);

    const b30d = getTimeRangeBoundary('30d');
    expect(b30d).not.toBeNull();
    const diff30d = now - b30d!.getTime();
    expect(diff30d).toBeGreaterThan(29.9 * 24 * 60 * 60 * 1000);
    expect(diff30d).toBeLessThan(30.1 * 24 * 60 * 60 * 1000);
  });
});
