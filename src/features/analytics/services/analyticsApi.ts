/**
 * Wordpace Analytics API Client (Phase 8)
 */

import type {
  TimeRangeFilter,
  OverviewAnalytics,
  WritingAnalytics,
  TypingAnalytics,
  MultiplayerAnalytics,
  KeyboardHeatmapData,
  PracticeRecommendation,
  UnifiedSessionItem,
  LeaderboardEntry,
  CompetitiveProfile,
} from '../types/analytics.js';

const API_BASE = '/api/v1';

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Accept': 'application/json' },
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || `API error ${res.status}`);
  }
  return res.json();
}

export const analyticsApi = {
  getOverview: (range: TimeRangeFilter) =>
    fetchJson<OverviewAnalytics>(`${API_BASE}/analytics/overview?range=${range}`),

  getWriting: (range: TimeRangeFilter) =>
    fetchJson<WritingAnalytics>(`${API_BASE}/analytics/writing?range=${range}`),

  getTyping: (range: TimeRangeFilter) =>
    fetchJson<TypingAnalytics>(`${API_BASE}/analytics/typing?range=${range}`),

  getMultiplayer: (range: TimeRangeFilter) =>
    fetchJson<MultiplayerAnalytics>(`${API_BASE}/analytics/multiplayer?range=${range}`),

  getKeyboardHeatmap: () =>
    fetchJson<KeyboardHeatmapData>(`${API_BASE}/analytics/keyboard`),

  getRecommendations: () =>
    fetchJson<{ recommendations: PracticeRecommendation[] }>(`${API_BASE}/analytics/recommendations`),

  getHistory: (limit = 20, offset = 0) =>
    fetchJson<{ sessions: UnifiedSessionItem[]; total: number }>(`${API_BASE}/analytics/history?limit=${limit}&offset=${offset}`),

  getCompetitiveProfile: () =>
    fetchJson<{ profile: CompetitiveProfile }>(`${API_BASE}/competitive/profile`),

  getLeaderboard: (type: 'rating' | 'speed' | 'victories' | 'friends', limit = 50, offset = 0) =>
    fetchJson<{ entries: LeaderboardEntry[]; total: number }>(
      `${API_BASE}/competitive/leaderboard?type=${type}&limit=${limit}&offset=${offset}`
    ),
};
