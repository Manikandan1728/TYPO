/**
 * Wordpace Performance Lab & Analytics Service (Phase 8)
 *
 * Provides aggregated analytics across writing, typing, and multiplayer disciplines,
 * key error heatmap metrics, practice recommendations, and unified session history.
 */

import { prisma } from '../../db/prisma.js';
import { getOrCreateCompetitiveProfile } from '../competitive/competitiveService.js';

export type TimeRangeFilter = '7d' | '30d' | '90d' | 'all';

export function getTimeRangeBoundary(range: TimeRangeFilter): Date | null {
  if (range === 'all') return null;
  const now = new Date();
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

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

export async function getUserOverviewAnalytics(userId: string, range: TimeRangeFilter): Promise<OverviewAnalytics> {
  const boundary = getTimeRangeBoundary(range);
  const dateFilter = boundary ? { gte: boundary } : undefined;

  // 1. Fetch writing metrics
  const writingSessions = await prisma.writingSession.findMany({
    where: {
      userId,
      ...(dateFilter ? { completedAt: dateFilter } : {}),
    },
    include: {
      evaluation: {
        select: { overallScore: true, evaluationType: true },
      },
    },
  });

  let totalWords = 0;
  let totalWritingSeconds = 0;
  let totalScoreSum = 0;
  let scoredEssays = 0;

  for (const s of writingSessions) {
    totalWritingSeconds += s.duration;
    if (s.metrics && typeof s.metrics === 'object' && 'wordCount' in s.metrics) {
      totalWords += Number((s.metrics as { wordCount?: number }).wordCount) || 0;
    } else {
      totalWords += s.essayText.trim().split(/\s+/).filter(Boolean).length;
    }

    const evalType = s.evaluation?.evaluationType;
    const isEvaluable = evalType !== 'non_evaluable' && evalType !== 'insufficient_content';
    if (s.evaluation?.overallScore != null && s.evaluation.overallScore > 0 && isEvaluable) {
      totalScoreSum += s.evaluation.overallScore;
      scoredEssays++;
    }
  }

  // 2. Fetch typing metrics
  const typingSessions = await prisma.typingSession.findMany({
    where: {
      userId,
      ...(dateFilter ? { completedAt: dateFilter } : {}),
    },
    select: {
      grossWpm: true,
      correctWpm: true,
      netWpm: true,
      accuracy: true,
      consistency: true,
    },
  });

  const typingCount = typingSessions.length;
  let sumGross = 0;
  let sumCorrect = 0;
  let sumNet = 0;
  let sumAcc = 0;
  let sumCons = 0;
  let topWpm = 0;

  for (const t of typingSessions) {
    sumGross += t.grossWpm;
    sumCorrect += t.correctWpm;
    sumNet += t.netWpm;
    sumAcc += t.accuracy;
    sumCons += t.consistency;
    if (t.correctWpm > topWpm) topWpm = t.correctWpm;
  }

  // 3. Fetch multiplayer metrics
  const raceParticipants = await prisma.multiplayerRaceParticipant.findMany({
    where: {
      userId,
      ...(dateFilter ? { createdAt: dateFilter } : {}),
    },
    select: {
      rank: true,
      isDNF: true,
      correctWpm: true,
    },
  });

  const totalRaces = raceParticipants.length;
  let victories = 0;
  let podiums = 0;
  let rankSum = 0;

  for (const p of raceParticipants) {
    rankSum += p.rank;
    if (!p.isDNF && p.rank === 1) victories++;
    if (!p.isDNF && p.rank <= 3) podiums++;
  }

  const compProfile = await getOrCreateCompetitiveProfile(userId);

  return {
    writing: {
      totalEssays: writingSessions.length,
      totalWords,
      totalMinutes: Math.round((totalWritingSeconds / 60) * 10) / 10,
      averageScore: scoredEssays > 0 ? Math.round((totalScoreSum / scoredEssays) * 10) / 10 : 0,
    },
    typing: {
      totalTests: typingCount,
      avgGrossWpm: typingCount > 0 ? Math.round((sumGross / typingCount) * 10) / 10 : 0,
      avgCorrectWpm: typingCount > 0 ? Math.round((sumCorrect / typingCount) * 10) / 10 : 0,
      avgNetWpm: typingCount > 0 ? Math.round((sumNet / typingCount) * 10) / 10 : 0,
      avgAccuracy: typingCount > 0 ? Math.round((sumAcc / typingCount) * 10) / 10 : 0,
      topWpm: Math.round(topWpm * 10) / 10,
      avgConsistency: typingCount > 0 ? Math.round((sumCons / typingCount) * 10) / 10 : 0,
    },
    multiplayer: {
      totalRaces,
      victories,
      podiums,
      winRate: totalRaces > 0 ? Math.round((victories / totalRaces) * 1000) / 10 : 0,
      podiumRate: totalRaces > 0 ? Math.round((podiums / totalRaces) * 1000) / 10 : 0,
      avgPlacement: totalRaces > 0 ? Math.round((rankSum / totalRaces) * 10) / 10 : 0,
      rating: compProfile.rating,
      division: compProfile.division,
      peakRating: compProfile.peakRating,
      winStreak: compProfile.winStreak,
    },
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
    score: number | null;
    duration: number;
  }>;
  criteriaScores: Record<string, number>;
}

export async function getWritingAnalytics(userId: string, range: TimeRangeFilter): Promise<WritingAnalytics> {
  const boundary = getTimeRangeBoundary(range);
  const sessions = await prisma.writingSession.findMany({
    where: {
      userId,
      ...(boundary ? { completedAt: { gte: boundary } } : {}),
    },
    orderBy: { completedAt: 'asc' },
    include: { evaluation: true },
  });

  let totalWords = 0;
  let totalDuration = 0;
  let scoreSum = 0;
  let scoredCount = 0;
  const criteriaTotals: Record<string, { sum: number; count: number }> = {};

  const trend = sessions.map((s) => {
    totalDuration += s.duration;
    let words = 0;
    if (s.metrics && typeof s.metrics === 'object' && 'wordCount' in s.metrics) {
      words = Number((s.metrics as { wordCount?: number }).wordCount) || 0;
    } else {
      words = s.essayText.trim().split(/\s+/).filter(Boolean).length;
    }
    totalWords += words;

    const evalType = s.evaluation?.evaluationType;
    const isEvaluable = evalType !== 'non_evaluable' && evalType !== 'insufficient_content';
    const score = (s.evaluation?.overallScore && isEvaluable) ? s.evaluation.overallScore : null;

    if (score !== null && score > 0) {
      scoreSum += score;
      scoredCount++;

      if (s.evaluation?.criteria && typeof s.evaluation.criteria === 'object') {
        const crit = s.evaluation.criteria as Record<string, { score?: number } | number>;
        for (const [key, val] of Object.entries(crit)) {
          const valNum = typeof val === 'number' ? val : (val?.score ?? 0);
          if (valNum > 0) {
            if (!criteriaTotals[key]) criteriaTotals[key] = { sum: 0, count: 0 };
            criteriaTotals[key].sum += valNum;
            criteriaTotals[key].count++;
          }
        }
      }
    }

    return {
      id: s.id,
      date: s.completedAt.toISOString(),
      topic: s.topic,
      wordCount: words,
      score,
      duration: s.duration,
    };
  });

  const criteriaScores: Record<string, number> = {};
  for (const [key, obj] of Object.entries(criteriaTotals)) {
    criteriaScores[key] = Math.round((obj.sum / obj.count) * 10) / 10;
  }

  return {
    totalEssays: sessions.length,
    totalWords,
    totalMinutes: Math.round((totalDuration / 60) * 10) / 10,
    averageScore: scoredCount > 0 ? Math.round((scoreSum / scoredCount) * 10) / 10 : 0,
    trend,
    criteriaScores,
  };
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

export async function getTypingAnalytics(userId: string, range: TimeRangeFilter): Promise<TypingAnalytics> {
  const boundary = getTimeRangeBoundary(range);
  const sessions = await prisma.typingSession.findMany({
    where: {
      userId,
      ...(boundary ? { completedAt: { gte: boundary } } : {}),
    },
    orderBy: { completedAt: 'asc' },
    select: {
      id: true,
      completedAt: true,
      grossWpm: true,
      correctWpm: true,
      netWpm: true,
      accuracy: true,
      consistency: true,
      duration: true,
    },
  });

  let sumWpm = 0;
  let sumAcc = 0;
  let sumCons = 0;
  let peakWpm = 0;

  const bins: Record<string, number> = {
    '< 40': 0,
    '40-59': 0,
    '60-79': 0,
    '80-99': 0,
    '100-119': 0,
    '120+': 0,
  };

  const trend = sessions.map((s) => {
    sumWpm += s.correctWpm;
    sumAcc += s.accuracy;
    sumCons += s.consistency;
    if (s.correctWpm > peakWpm) peakWpm = s.correctWpm;

    if (s.correctWpm < 40) bins['< 40']++;
    else if (s.correctWpm < 60) bins['40-59']++;
    else if (s.correctWpm < 80) bins['60-79']++;
    else if (s.correctWpm < 100) bins['80-99']++;
    else if (s.correctWpm < 120) bins['100-119']++;
    else bins['120+']++;

    return {
      id: s.id,
      date: s.completedAt.toISOString(),
      grossWpm: s.grossWpm,
      correctWpm: s.correctWpm,
      netWpm: s.netWpm,
      accuracy: s.accuracy,
      consistency: s.consistency,
      duration: s.duration,
    };
  });

  const count = sessions.length;
  const wpmDistribution = Object.entries(bins).map(([bin, c]) => ({ bin, count: c }));

  return {
    totalTests: count,
    averageWpm: count > 0 ? Math.round((sumWpm / count) * 10) / 10 : 0,
    averageAccuracy: count > 0 ? Math.round((sumAcc / count) * 10) / 10 : 0,
    averageConsistency: count > 0 ? Math.round((sumCons / count) * 10) / 10 : 0,
    peakWpm: Math.round(peakWpm * 10) / 10,
    trend,
    wpmDistribution,
  };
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

export async function getMultiplayerAnalytics(userId: string, range: TimeRangeFilter): Promise<MultiplayerAnalytics> {
  const boundary = getTimeRangeBoundary(range);

  const [participants, ratingHistory] = await Promise.all([
    prisma.multiplayerRaceParticipant.findMany({
      where: {
        userId,
        ...(boundary ? { createdAt: { gte: boundary } } : {}),
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.competitiveRatingHistory.findMany({
      where: {
        userId,
        ...(boundary ? { createdAt: { gte: boundary } } : {}),
      },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  const totalRaces = participants.length;
  let victories = 0;
  let podiums = 0;
  let dnfCount = 0;
  let rankSum = 0;
  let wpmSum = 0;

  for (const p of participants) {
    rankSum += p.rank;
    wpmSum += p.correctWpm;
    if (p.isDNF) dnfCount++;
    else {
      if (p.rank === 1) victories++;
      if (p.rank <= 3) podiums++;
    }
  }

  return {
    totalRaces,
    victories,
    podiums,
    winRate: totalRaces > 0 ? Math.round((victories / totalRaces) * 1000) / 10 : 0,
    podiumRate: totalRaces > 0 ? Math.round((podiums / totalRaces) * 1000) / 10 : 0,
    dnfCount,
    dnfRate: totalRaces > 0 ? Math.round((dnfCount / totalRaces) * 1000) / 10 : 0,
    averagePlacement: totalRaces > 0 ? Math.round((rankSum / totalRaces) * 10) / 10 : 0,
    averageWpm: totalRaces > 0 ? Math.round((wpmSum / totalRaces) * 10) / 10 : 0,
    ratingProgression: ratingHistory.map((h) => ({
      raceId: h.raceId,
      date: h.createdAt.toISOString(),
      preRating: h.preRating,
      postRating: h.postRating,
      ratingDelta: h.ratingDelta,
      placementRank: h.placementRank,
      opponentsCount: h.opponentsCount,
    })),
  };
}

export interface KeyboardHeatmapData {
  characters: Array<{
    character: string;
    attempts: number;
    errors: number;
    errorRate: number; // percentage 0-100
    corrections: number;
    accuracy: number;  // percentage 0-100
  }>;
  weakestKeys: string[];
  strongestKeys: string[];
  totalKeystrokes: number;
  totalErrors: number;
  overallAccuracy: number;
}

export async function getKeyboardWeaknessHeatmap(userId: string): Promise<KeyboardHeatmapData> {
  const stats = await prisma.characterStatistic.findMany({
    where: { userId },
  });

  let totalAttempts = 0;
  let totalErrors = 0;

  const characters = stats.map((s) => {
    totalAttempts += s.attempts;
    totalErrors += s.errors;
    const errorRate = s.attempts > 0 ? Math.round((s.errors / s.attempts) * 1000) / 10 : 0;
    const accuracy = s.attempts > 0 ? Math.round(((s.attempts - s.errors) / s.attempts) * 1000) / 10 : 100;
    return {
      character: s.expectedCharacter,
      attempts: s.attempts,
      errors: s.errors,
      errorRate,
      corrections: s.corrections,
      accuracy,
    };
  });

  // Sort by error rate for keys with meaningful attempts (>= 5)
  const qualified = characters.filter((c) => c.attempts >= 5);
  qualified.sort((a, b) => b.errorRate - a.errorRate);

  const weakestKeys = qualified.slice(0, 5).map((c) => c.character);
  const strongestKeys = [...qualified].sort((a, b) => b.accuracy - a.accuracy).slice(0, 5).map((c) => c.character);

  const overallAccuracy = totalAttempts > 0
    ? Math.round(((totalAttempts - totalErrors) / totalAttempts) * 1000) / 10
    : 100;

  return {
    characters,
    weakestKeys,
    strongestKeys,
    totalKeystrokes: totalAttempts,
    totalErrors,
    overallAccuracy,
  };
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

export async function getPracticeRecommendations(userId: string): Promise<PracticeRecommendation[]> {
  const recommendations: PracticeRecommendation[] = [];

  const [heatmap, typingStats, overview] = await Promise.all([
    getKeyboardWeaknessHeatmap(userId),
    getTypingAnalytics(userId, '30d'),
    getUserOverviewAnalytics(userId, '30d'),
  ]);

  // 1. Weak keys drill
  if (heatmap.weakestKeys.length > 0) {
    const keysStr = heatmap.weakestKeys.join(' ');
    recommendations.push({
      id: 'targeted-key-drill',
      category: 'keys',
      title: 'Targeted Key Accuracy Drill',
      description: `Keys [${keysStr}] show elevated error rates. Focus on deliberate, controlled repetitions without looking down.`,
      actionText: 'Practice Key Drills',
      actionRoute: `/practice?keys=${encodeURIComponent(keysStr)}`,
      priority: 'high',
    });
  }

  // 2. High error rate / low accuracy
  if (typingStats.averageAccuracy > 0 && typingStats.averageAccuracy < 95) {
    recommendations.push({
      id: 'slow-down-for-accuracy',
      category: 'accuracy',
      title: 'Muscle Memory Precision Session',
      description: `Your average accuracy is ${typingStats.averageAccuracy}%. Slow down by 10-15 WPM to build muscle memory before speeding up.`,
      actionText: 'Launch Accuracy Practice',
      actionRoute: '/practice?mode=accuracy',
      priority: 'high',
    });
  }

  // 3. Low consistency / rhythm
  if (typingStats.averageConsistency > 0 && typingStats.averageConsistency < 75) {
    recommendations.push({
      id: 'rhythm-pacing',
      category: 'speed',
      title: 'Rhythm & Metronome Pacing',
      description: `Your typing consistency is ${typingStats.averageConsistency}%. Smooth keystroke cadence prevents burst-and-stall penalties.`,
      actionText: 'Start Metronome Run',
      actionRoute: '/practice?mode=rhythm',
      priority: 'medium',
    });
  }

  // 4. Writing Studio recommendation
  if (overview.writing.totalEssays < 3) {
    recommendations.push({
      id: 'essay-lexical-drill',
      category: 'writing',
      title: 'Deep Writing & Analytical Flow',
      description: 'Strengthen your vocabulary, rhetorical coherence, and argumentation with an AI-evaluated prompt in Writing Studio.',
      actionText: 'Enter Writing Studio',
      actionRoute: '/studio',
      priority: 'medium',
    });
  }

  // 5. Ranked multiplayer recommendation
  if (overview.multiplayer.totalRaces < 5) {
    recommendations.push({
      id: 'provisional-ranked-race',
      category: 'ranked',
      title: 'Placement Calibration in Ranked Arena',
      description: 'Complete your provisional placement races to establish your official TYPO Competitive Division standing.',
      actionText: 'Queue for Ranked Match',
      actionRoute: '/multiplayer',
      priority: 'high',
    });
  } else if (overview.multiplayer.winRate >= 50) {
    recommendations.push({
      id: 'division-climb',
      category: 'ranked',
      title: 'Division Promotion Challenge',
      description: `You have a ${overview.multiplayer.winRate}% win rate in division ${overview.multiplayer.division}. Challenge higher-ranked racers to advance!`,
      actionText: 'Race Live Opponents',
      actionRoute: '/multiplayer',
      priority: 'low',
    });
  }

  return recommendations;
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

export async function getUnifiedSessionHistory(userId: string, limit = 20, offset = 0): Promise<{ sessions: UnifiedSessionItem[]; total: number }> {
  const boundedLimit = Math.min(Math.max(1, limit), 50);

  const [writing, typing, races] = await Promise.all([
    prisma.writingSession.findMany({
      where: { userId },
      orderBy: { completedAt: 'desc' },
      take: boundedLimit,
      include: { evaluation: true },
    }),
    prisma.typingSession.findMany({
      where: { userId },
      orderBy: { completedAt: 'desc' },
      take: boundedLimit,
    }),
    prisma.multiplayerRaceParticipant.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: boundedLimit,
      include: { race: true },
    }),
  ]);

  const items: UnifiedSessionItem[] = [];

  for (const w of writing) {
    items.push({
      id: w.id,
      type: 'writing',
      title: w.topic,
      completedAt: w.completedAt.toISOString(),
      duration: w.duration,
      metricLabel: 'Score',
      metricValue: w.evaluation?.overallScore ? `${w.evaluation.overallScore}/100` : 'Evaluated',
      secondaryLabel: 'Category',
      secondaryValue: w.category,
    });
  }

  for (const t of typing) {
    items.push({
      id: t.id,
      type: 'typing',
      title: `Solo Practice — ${t.mode}`,
      completedAt: t.completedAt.toISOString(),
      duration: t.duration,
      metricLabel: 'Net WPM',
      metricValue: `${Math.round(t.netWpm)} WPM`,
      secondaryLabel: 'Accuracy',
      secondaryValue: `${Math.round(t.accuracy)}%`,
    });
  }

  for (const r of races) {
    items.push({
      id: r.id,
      type: 'multiplayer',
      title: r.race.passageTitle || 'Multiplayer Grand Prix',
      completedAt: r.createdAt.toISOString(),
      duration: Math.round(r.finishTimeMs / 1000),
      metricLabel: 'Rank',
      metricValue: r.isDNF ? 'DNF' : `#${r.rank}`,
      secondaryLabel: 'Speed',
      secondaryValue: `${Math.round(r.correctWpm)} WPM`,
    });
  }

  // Sort by date descending
  items.sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());

  const sliced = items.slice(offset, offset + boundedLimit);
  return { sessions: sliced, total: items.length };
}
