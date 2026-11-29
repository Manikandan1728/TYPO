/**
 * Wordpace Analytics Zustand Store (Phase 8)
 */

import { create } from 'zustand';
import type {
  TimeRangeFilter,
  OverviewAnalytics,
  WritingAnalytics,
  TypingAnalytics,
  MultiplayerAnalytics,
  KeyboardHeatmapData,
  PracticeRecommendation,
  UnifiedSessionItem,
} from '../types/analytics.js';
import { analyticsApi } from '../services/analyticsApi.js';

export type PerformanceTab =
  | 'overview'
  | 'writing'
  | 'typing'
  | 'keyboard'
  | 'multiplayer'
  | 'recommendations'
  | 'history';

interface AnalyticsState {
  activeTab: PerformanceTab;
  timeRange: TimeRangeFilter;
  isLoading: boolean;
  error: string | null;

  // Cached data
  overview: OverviewAnalytics | null;
  writing: WritingAnalytics | null;
  typing: TypingAnalytics | null;
  multiplayer: MultiplayerAnalytics | null;
  heatmap: KeyboardHeatmapData | null;
  recommendations: PracticeRecommendation[];
  history: UnifiedSessionItem[];
  historyTotal: number;

  setActiveTab: (tab: PerformanceTab) => void;
  setTimeRange: (range: TimeRangeFilter) => void;
  loadActiveTabData: () => Promise<void>;
  loadAllData: () => Promise<void>;
}

export const useAnalyticsStore = create<AnalyticsState>((set, get) => ({
  activeTab: 'overview',
  timeRange: '30d',
  isLoading: false,
  error: null,

  overview: null,
  writing: null,
  typing: null,
  multiplayer: null,
  heatmap: null,
  recommendations: [],
  history: [],
  historyTotal: 0,

  setActiveTab: (tab) => {
    set({ activeTab: tab });
    get().loadActiveTabData();
  },

  setTimeRange: (range) => {
    set({ timeRange: range });
    get().loadActiveTabData();
  },

  loadActiveTabData: async () => {
    const { activeTab, timeRange } = get();
    set({ isLoading: true, error: null });

    try {
      if (activeTab === 'overview') {
        const [overview, recommendations] = await Promise.all([
          analyticsApi.getOverview(timeRange),
          analyticsApi.getRecommendations().then((r) => r.recommendations).catch(() => []),
        ]);
        set({ overview, recommendations, isLoading: false });
      } else if (activeTab === 'writing') {
        const writing = await analyticsApi.getWriting(timeRange);
        set({ writing, isLoading: false });
      } else if (activeTab === 'typing') {
        const typing = await analyticsApi.getTyping(timeRange);
        set({ typing, isLoading: false });
      } else if (activeTab === 'keyboard') {
        const heatmap = await analyticsApi.getKeyboardHeatmap();
        set({ heatmap, isLoading: false });
      } else if (activeTab === 'multiplayer') {
        const multiplayer = await analyticsApi.getMultiplayer(timeRange);
        set({ multiplayer, isLoading: false });
      } else if (activeTab === 'recommendations') {
        const { recommendations } = await analyticsApi.getRecommendations();
        set({ recommendations, isLoading: false });
      } else if (activeTab === 'history') {
        const { sessions, total } = await analyticsApi.getHistory(30, 0);
        set({ history: sessions, historyTotal: total, isLoading: false });
      }
    } catch (err) {
      console.error('[AnalyticsStore] Error loading tab data:', err);
      set({
        error: err instanceof Error ? err.message : 'Failed to load analytics data',
        isLoading: false,
      });
    }
  },

  loadAllData: async () => {
    const { timeRange } = get();
    set({ isLoading: true, error: null });

    try {
      const [overview, writing, typing, multiplayer, heatmap, recs, hist] = await Promise.allSettled([
        analyticsApi.getOverview(timeRange),
        analyticsApi.getWriting(timeRange),
        analyticsApi.getTyping(timeRange),
        analyticsApi.getMultiplayer(timeRange),
        analyticsApi.getKeyboardHeatmap(),
        analyticsApi.getRecommendations(),
        analyticsApi.getHistory(30, 0),
      ]);

      set({
        overview: overview.status === 'fulfilled' ? overview.value : null,
        writing: writing.status === 'fulfilled' ? writing.value : null,
        typing: typing.status === 'fulfilled' ? typing.value : null,
        multiplayer: multiplayer.status === 'fulfilled' ? multiplayer.value : null,
        heatmap: heatmap.status === 'fulfilled' ? heatmap.value : null,
        recommendations: recs.status === 'fulfilled' ? recs.value.recommendations : [],
        history: hist.status === 'fulfilled' ? hist.value.sessions : [],
        historyTotal: hist.status === 'fulfilled' ? hist.value.total : 0,
        isLoading: false,
      });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to load analytics',
        isLoading: false,
      });
    }
  },
}));
