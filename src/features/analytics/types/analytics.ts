/**
 * Wordpace Analytics & Competitive Types (Phase 8)
 */

export type TimeRangeFilter = '7d' | '30d' | '90d' | 'all';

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

export interface OverviewAnalytics {
  writing: {
    totalEssays: number;
    totalWords: number;
    totalMinutes: number;
    averageScore: number;
  };
  typing: {
    totalTests: number;
    avgGrossWpm: number;
    avgCorrectWpm: number;
    avgNetWpm: number;
    avgAccuracy: number;
    topWpm: number;
    avgConsistency: number;
  };
  multiplayer: {
    totalRaces: number;
    victories: number;
    podiums: number;
    winRate: number;
    podiumRate: number;
    avgPlacement: number;
    rating: number;
    division: string;
    peakRating: number;
    winStreak: number;
  };
}

export interface WritingAnalytics {
  totalEssays: number;
  totalWords: number;
  totalMinutes: number;
  averageScore: number;
  trend: Array<{
    id: string;
    date: string;
    topic: string;
    wordCount: number;
    score: number;
    duration: number;
  }>;
  criteriaScores: Record<string, number>;
}

export interface TypingAnalytics {
  totalTests: number;
  averageWpm: number;
  averageAccuracy: number;
  averageConsistency: number;
  peakWpm: number;
  trend: Array<{
    id: string;
    date: string;
    grossWpm: number;
    correctWpm: number;
    netWpm: number;
    accuracy: number;
    consistency: number;
    duration: number;
  }>;
  wpmDistribution: Array<{ bin: string; count: number }>;
}

export interface MultiplayerAnalytics {
  totalRaces: number;
  victories: number;
  podiums: number;
  winRate: number;
  podiumRate: number;
  dnfCount: number;
  dnfRate: number;
  averagePlacement: number;
  averageWpm: number;
  ratingProgression: Array<{
    raceId: string;
    date: string;
    preRating: number;
    postRating: number;
    ratingDelta: number;
    placementRank: number;
    opponentsCount: number;
  }>;
}

export interface KeyboardHeatmapData {
  characters: Array<{
    character: string;
    attempts: number;
    errors: number;
    errorRate: number;
    corrections: number;
    accuracy: number;
  }>;
  weakestKeys: string[];
  strongestKeys: string[];
  totalKeystrokes: number;
  totalErrors: number;
  overallAccuracy: number;
}

export interface PracticeRecommendation {
  id: string;
  category: 'accuracy' | 'speed' | 'keys' | 'writing' | 'ranked';
  title: string;
  description: string;
  actionText: string;
  actionRoute: string;
  priority: 'high' | 'medium' | 'low';
}

export interface UnifiedSessionItem {
  id: string;
  type: 'writing' | 'typing' | 'multiplayer';
  title: string;
  completedAt: string;
  duration: number;
  metricLabel: string;
  metricValue: string;
  secondaryLabel?: string;
  secondaryValue?: string;
}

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

export interface CompetitiveProfile {
  id: string;
  userId: string;
  rating: number;
  provisionalMatchesRemaining: number;
  rankedRacesCount: number;
  rankedVictories: number;
  rankedPodiums: number;
  peakRating: number;
  division: CompetitiveDivision;
  winStreak: number;
  bestWinStreak: number;
}
