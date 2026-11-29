/**
 * Wordpace Authoritative Competitive Rating Engine (Phase 8)
 *
 * Implements multiplayer pairwise Elo calculations based on official finish snapshots.
 * - Initial rating: 1000
 * - Provisional factor: K=40 for first 10 ranked races
 * - Settled factor: K=24 for racers with >=10 ranked races
 * - Normalized across N-1 opponents in multi-car races
 * - Strict zero-sum balance under identical K-factors
 * - Ranked divisions: Bronze, Silver, Gold, Platinum, Diamond, Master, Apex
 */

export type CompetitiveDivision =
  | 'BRONZE'
  | 'SILVER'
  | 'GOLD'
  | 'PLATINUM'
  | 'DIAMOND'
  | 'MASTER'
  | 'APEX';

export const DIVISION_THRESHOLDS: Record<CompetitiveDivision, { min: number; max: number; label: string; color: string }> = {
  BRONZE: { min: 0, max: 799.99, label: 'Bronze', color: 'text-amber-600' },
  SILVER: { min: 800, max: 999.99, label: 'Silver', color: 'text-slate-400' },
  GOLD: { min: 1000, max: 1199.99, label: 'Gold', color: 'text-yellow-400' },
  PLATINUM: { min: 1200, max: 1399.99, label: 'Platinum', color: 'text-cyan-400' },
  DIAMOND: { min: 1400, max: 1599.99, label: 'Diamond', color: 'text-indigo-400' },
  MASTER: { min: 1600, max: 1799.99, label: 'Master', color: 'text-fuchsia-400' },
  APEX: { min: 1800, max: Infinity, label: 'Apex', color: 'text-rose-400' },
};

export const INITIAL_RATING = 1000.0;
export const PROVISIONAL_RACES_COUNT = 10;
export const K_PROVISIONAL = 40;
export const K_SETTLED = 24;

export function getDivisionForRating(rating: number): CompetitiveDivision {
  if (rating >= 1800) return 'APEX';
  if (rating >= 1600) return 'MASTER';
  if (rating >= 1400) return 'DIAMOND';
  if (rating >= 1200) return 'PLATINUM';
  if (rating >= 1000) return 'GOLD';
  if (rating >= 800) return 'SILVER';
  return 'BRONZE';
}

export interface ParticipantRatingInput {
  userId: string;
  currentRating: number;
  provisionalMatchesRemaining: number;
  rank: number; // 1-indexed finishing rank (1 = 1st place)
  isDNF: boolean;
}

export interface ParticipantRatingOutput {
  userId: string;
  preRating: number;
  postRating: number;
  ratingDelta: number;
  division: CompetitiveDivision;
  provisionalMatchesRemaining: number;
  placementRank: number;
  opponentsCount: number;
}

/**
 * Computes the expected score of racer A against opponent B.
 * Standard logistic Elo curve: E_A = 1 / (1 + 10^((R_B - R_A) / 400))
 */
export function calculateExpectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

/**
 * Determines actual match outcome S_AB for racer A against opponent B.
 */
export function calculateActualScore(
  rankA: number,
  isDnfA: boolean,
  rankB: number,
  isDnfB: boolean
): number {
  // If both DNF, count as tie
  if (isDnfA && isDnfB) return 0.5;
  // If A DNF but B did not, A loses
  if (isDnfA) return 0.0;
  // If B DNF but A did not, A wins
  if (isDnfB) return 1.0;

  // Otherwise compare finishing positions
  if (rankA < rankB) return 1.0;
  if (rankA > rankB) return 0.0;
  return 0.5; // Tie
}

/**
 * Calculate pairwise Elo updates for all participants in a ranked race.
 * Bounded to N >= 1 participants. If N=1, delta is 0.
 */
export function calculateRaceRatingUpdates(
  participants: ParticipantRatingInput[]
): ParticipantRatingOutput[] {
  const n = participants.length;
  if (n <= 1) {
    return participants.map((p) => {
      const remainingProvisional = Math.max(0, p.provisionalMatchesRemaining - 1);
      return {
        userId: p.userId,
        preRating: p.currentRating,
        postRating: p.currentRating,
        ratingDelta: 0,
        division: getDivisionForRating(p.currentRating),
        provisionalMatchesRemaining: remainingProvisional,
        placementRank: p.rank,
        opponentsCount: 0,
      };
    });
  }

  const opponentsCount = n - 1;

  return participants.map((pA) => {
    const kFactor = pA.provisionalMatchesRemaining > 0 ? K_PROVISIONAL : K_SETTLED;
    let totalScoreDiff = 0;

    for (const pB of participants) {
      if (pA.userId === pB.userId) continue;

      const expected = calculateExpectedScore(pA.currentRating, pB.currentRating);
      const actual = calculateActualScore(pA.rank, pA.isDNF, pB.rank, pB.isDNF);
      totalScoreDiff += (actual - expected);
    }

    // Average across opponents, then multiply by K
    const delta = (kFactor / opponentsCount) * totalScoreDiff;
    const roundedDelta = Math.round(delta * 10) / 10;
    const newRating = Math.max(100, Math.round((pA.currentRating + roundedDelta) * 10) / 10);
    const remainingProvisional = Math.max(0, pA.provisionalMatchesRemaining - 1);

    return {
      userId: pA.userId,
      preRating: pA.currentRating,
      postRating: newRating,
      ratingDelta: roundedDelta,
      division: getDivisionForRating(newRating),
      provisionalMatchesRemaining: remainingProvisional,
      placementRank: pA.rank,
      opponentsCount,
    };
  });
}
