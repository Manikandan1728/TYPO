/**
 * Performance Lab Page — Phase 8
 *
 * Route: /analytics
 */

import { useEffect } from 'react';
import { useAnalyticsStore, type PerformanceTab } from '../features/analytics/store/useAnalyticsStore.js';
import type { TimeRangeFilter } from '../features/analytics/types/analytics.js';
import { KeyboardHeatmap } from '../features/analytics/components/KeyboardHeatmap.js';
import { TrendChart } from '../features/analytics/components/TrendChart.js';
import { RecommendationCards } from '../features/analytics/components/RecommendationCards.js';
import { ReplayTimeline } from '../features/analytics/components/ReplayTimeline.js';
import { DIVISION_THRESHOLDS, type CompetitiveDivision } from '../features/analytics/types/analytics.js';

const TABS: Array<{ id: PerformanceTab; label: string; icon: string }> = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'writing', label: 'Writing Studio', icon: '✍️' },
  { id: 'typing', label: 'Typing Mechanics', icon: '⚡' },
  { id: 'keyboard', label: 'Keyboard Heatmap', icon: '⌨️' },
  { id: 'multiplayer', label: 'Multiplayer Racing', icon: '🏁' },
  { id: 'recommendations', label: 'Practice Insights', icon: '🎯' },
  { id: 'history', label: 'Session History', icon: '📜' },
];

const TIME_RANGES: Array<{ id: TimeRangeFilter; label: string }> = [
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: '90d', label: '90 Days' },
  { id: 'all', label: 'All Time' },
];

export function PerformanceLabPage() {
  const {
    activeTab,
    timeRange,
    isLoading,
    error,
    overview,
    writing,
    typing,
    multiplayer,
    heatmap,
    recommendations,
    history,
    setActiveTab,
    setTimeRange,
    loadActiveTabData,
  } = useAnalyticsStore();

  useEffect(() => {
    loadActiveTabData();
  }, [activeTab, timeRange, loadActiveTabData]);

  const renderOverviewTab = () => {
    if (!overview) return null;

    const divInfo = DIVISION_THRESHOLDS[overview.multiplayer.division as CompetitiveDivision] || {
      label: overview.multiplayer.division,
      color: 'text-yellow-400',
    };

    return (
      <div className="space-y-6">
        {/* Top 3 Core Disciplines */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Writing KPI Card */}
          <div className="bg-surface border border-subtle hover:border-borderMuted rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono uppercase text-muted">Writing Studio</span>
                <span className="text-lg">✍️</span>
              </div>
              <div className="text-3xl font-display font-bold text-white">
                {overview.writing.averageScore > 0 ? `${overview.writing.averageScore}/100` : '—'}
              </div>
              <div className="text-xs text-muted mt-1">Average Evaluation Score</div>
            </div>

            <div className="mt-5 pt-4 border-t border-subtle grid grid-cols-2 gap-3 text-xs font-mono">
              <div>
                <span className="text-muted block">Essays Completed</span>
                <span className="text-white font-bold text-sm">{overview.writing.totalEssays}</span>
              </div>
              <div>
                <span className="text-muted block">Words Composed</span>
                <span className="text-white font-bold text-sm">{overview.writing.totalWords.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Typing KPI Card */}
          <div className="bg-surface border border-subtle hover:border-lime/40 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono uppercase text-muted">Typing Performance</span>
                <span className="text-lg">⚡</span>
              </div>
              <div className="text-3xl font-display font-bold text-lime">
                {overview.typing.avgCorrectWpm} <span className="text-base font-normal text-muted">WPM</span>
              </div>
              <div className="text-xs text-muted mt-1">Average Correct Speed</div>
            </div>

            <div className="mt-5 pt-4 border-t border-subtle grid grid-cols-2 gap-3 text-xs font-mono">
              <div>
                <span className="text-muted block">Peak Speed</span>
                <span className="text-white font-bold text-sm">{overview.typing.topWpm} WPM</span>
              </div>
              <div>
                <span className="text-muted block">Accuracy</span>
                <span className="text-white font-bold text-sm">{overview.typing.avgAccuracy}%</span>
              </div>
            </div>
          </div>

          {/* Multiplayer Racing Card */}
          <div className="bg-surface border border-subtle hover:border-borderMuted rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono uppercase text-muted">Competitive Racing</span>
                <span className="text-lg">🏁</span>
              </div>
              <div className="flex items-baseline gap-2">
                <div className="text-3xl font-display font-bold text-white">
                  {Math.round(overview.multiplayer.rating)}
                </div>
                <span className={`text-xs font-mono font-bold uppercase ${divInfo.color}`}>
                  {divInfo.label}
                </span>
              </div>
              <div className="text-xs text-muted mt-1">Current Rating &amp; Division</div>
            </div>

            <div className="mt-5 pt-4 border-t border-subtle grid grid-cols-2 gap-3 text-xs font-mono">
              <div>
                <span className="text-muted block">Win Rate</span>
                <span className="text-white font-bold text-sm">{overview.multiplayer.winRate}%</span>
              </div>
              <div>
                <span className="text-muted block">Victories</span>
                <span className="text-white font-bold text-sm">{overview.multiplayer.victories} wins</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actionable Recommendations Preview */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-display font-semibold text-white">Recommended Practice Drills</h3>
            <button
              onClick={() => setActiveTab('recommendations')}
              className="text-xs font-mono text-lime hover:underline"
            >
              View All ({recommendations.length}) →
            </button>
          </div>
          <RecommendationCards recommendations={recommendations.slice(0, 2)} />
        </div>
      </div>
    );
  };

  const renderWritingTab = () => {
    if (!writing) return null;

    const trendPoints = writing.trend.map((t) => ({
      label: new Date(t.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      value: t.score,
    }));

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-surface border border-subtle rounded-xl p-4">
            <div className="text-xs text-muted font-mono uppercase">Total Essays</div>
            <div className="text-3xl font-display font-bold text-white mt-1">{writing.totalEssays}</div>
          </div>
          <div className="bg-surface border border-subtle rounded-xl p-4">
            <div className="text-xs text-muted font-mono uppercase">Total Words Written</div>
            <div className="text-3xl font-display font-bold text-white mt-1">{writing.totalWords.toLocaleString()}</div>
          </div>
          <div className="bg-surface border border-subtle rounded-xl p-4">
            <div className="text-xs text-muted font-mono uppercase">Writing Time</div>
            <div className="text-3xl font-display font-bold text-white mt-1">{writing.totalMinutes} min</div>
          </div>
          <div className="bg-surface border border-subtle rounded-xl p-4">
            <div className="text-xs text-muted font-mono uppercase">Average Evaluation Score</div>
            <div className="text-3xl font-display font-bold text-lime mt-1">{writing.averageScore} / 100</div>
          </div>
        </div>

        {/* Score Trend */}
        <div className="bg-surface border border-subtle rounded-xl p-6">
          <h3 className="text-base font-display font-semibold text-white mb-2">Evaluation Score Trajectory</h3>
          <TrendChart data={trendPoints} unit="/ 100" strokeColor="#C6F432" title="Writing Score Over Time" />
        </div>

        {/* Criteria Breakdown */}
        {Object.keys(writing.criteriaScores).length > 0 && (
          <div className="bg-surface border border-subtle rounded-xl p-6">
            <h3 className="text-base font-display font-semibold text-white mb-4">Rubric Dimension Mastery</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {Object.entries(writing.criteriaScores).map(([crit, val]) => (
                <div key={crit} className="bg-surfaceElevated border border-borderMuted rounded-lg p-3">
                  <div className="flex justify-between items-center text-xs font-mono mb-1">
                    <span className="text-muted capitalize">{crit}</span>
                    <span className="text-white font-bold">{val} / 10</span>
                  </div>
                  <div className="w-full bg-midnight rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-lime h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, (val / 10) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderTypingTab = () => {
    if (!typing) return null;

    const trendPoints = typing.trend.map((t) => ({
      label: new Date(t.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      value: Math.round(t.correctWpm),
    }));

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-surface border border-subtle rounded-xl p-4">
            <div className="text-xs text-muted font-mono uppercase">Average Speed</div>
            <div className="text-3xl font-display font-bold text-lime mt-1">{typing.averageWpm} WPM</div>
          </div>
          <div className="bg-surface border border-subtle rounded-xl p-4">
            <div className="text-xs text-muted font-mono uppercase">Peak Verified Speed</div>
            <div className="text-3xl font-display font-bold text-white mt-1">{typing.peakWpm} WPM</div>
          </div>
          <div className="bg-surface border border-subtle rounded-xl p-4">
            <div className="text-xs text-muted font-mono uppercase">Average Accuracy</div>
            <div className="text-3xl font-display font-bold text-white mt-1">{typing.averageAccuracy}%</div>
          </div>
          <div className="bg-surface border border-subtle rounded-xl p-4">
            <div className="text-xs text-muted font-mono uppercase">Typing Consistency</div>
            <div className="text-3xl font-display font-bold text-white mt-1">{typing.averageConsistency}%</div>
          </div>
        </div>

        {/* WPM Trend Chart */}
        <div className="bg-surface border border-subtle rounded-xl p-6">
          <h3 className="text-base font-display font-semibold text-white mb-2">Speed Progression Trajectory</h3>
          <TrendChart data={trendPoints} unit="WPM" strokeColor="#C6F432" title="Net WPM Over Time" />
        </div>

        {/* Speed Distribution Histogram */}
        {typing.wpmDistribution && (
          <div className="bg-surface border border-subtle rounded-xl p-6">
            <h3 className="text-base font-display font-semibold text-white mb-4">Speed Distribution Histogram</h3>
            <div className="flex items-end gap-3 h-36 pt-4 border-b border-subtle">
              {typing.wpmDistribution.map((item) => {
                const maxCount = Math.max(...typing.wpmDistribution.map((d) => d.count), 1);
                const heightPct = Math.round((item.count / maxCount) * 100);
                return (
                  <div key={item.bin} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-mono text-muted">{item.count}</span>
                    <div
                      style={{ height: `${Math.max(8, heightPct)}%` }}
                      className="w-full bg-lime/30 hover:bg-lime border border-lime/60 rounded-t transition-all"
                    />
                    <span className="text-[10px] font-mono text-muted mt-1">{item.bin}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderMultiplayerTab = () => {
    if (!multiplayer) return null;

    const ratingPoints = multiplayer.ratingProgression.map((r) => ({
      label: new Date(r.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      value: Math.round(r.postRating),
    }));

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-surface border border-subtle rounded-xl p-4">
            <div className="text-xs text-muted font-mono uppercase">Total Races</div>
            <div className="text-3xl font-display font-bold text-white mt-1">{multiplayer.totalRaces}</div>
          </div>
          <div className="bg-surface border border-subtle rounded-xl p-4">
            <div className="text-xs text-muted font-mono uppercase">Victories (1st Place)</div>
            <div className="text-3xl font-display font-bold text-yellow-400 mt-1">{multiplayer.victories}</div>
          </div>
          <div className="bg-surface border border-subtle rounded-xl p-4">
            <div className="text-xs text-muted font-mono uppercase">Podium Rate</div>
            <div className="text-3xl font-display font-bold text-lime mt-1">{multiplayer.podiumRate}%</div>
          </div>
          <div className="bg-surface border border-subtle rounded-xl p-4">
            <div className="text-xs text-muted font-mono uppercase">Average Placement</div>
            <div className="text-3xl font-display font-bold text-white mt-1">
              {multiplayer.averagePlacement > 0 ? `#${multiplayer.averagePlacement}` : '—'}
            </div>
          </div>
        </div>

        {/* Rating Progression */}
        <div className="bg-surface border border-subtle rounded-xl p-6">
          <h3 className="text-base font-display font-semibold text-white mb-2">Elo Rating History</h3>
          <TrendChart
            data={ratingPoints}
            unit="Rating"
            strokeColor="#38BDF8"
            fillColor="rgba(56, 189, 248, 0.15)"
            title="Authoritative Rating Changes"
          />
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-midnight text-white pt-24 pb-16 px-4 md:px-8 max-w-7xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-subtle pb-6">
        <div>
          <div className="text-xs font-mono text-lime uppercase tracking-wider mb-1">
            Telemetry &amp; Diagnostics
          </div>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-white">
            Performance Lab
          </h1>
          <p className="text-sm text-muted mt-1 max-w-2xl">
            Unified analytics across writing intelligence, typing precision, QWERTY error distributions, and competitive matchmaking.
          </p>
        </div>

        {/* Time range selector */}
        <div className="flex bg-surface border border-subtle rounded-xl p-1 gap-1 self-start md:self-auto">
          {TIME_RANGES.map((r) => (
            <button
              key={r.id}
              onClick={() => setTimeRange(r.id)}
              className={`px-3 py-1.5 text-xs font-mono rounded-lg transition-all ${
                timeRange === r.id
                  ? 'bg-lime text-midnight font-bold'
                  : 'text-muted hover:text-white'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-subtle scrollbar-none">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2.5 rounded-xl text-xs font-mono font-semibold flex items-center gap-2 whitespace-nowrap transition-all ${
              activeTab === t.id
                ? 'bg-surfaceElevated border border-lime text-lime shadow-sm'
                : 'bg-surface/50 border border-transparent text-muted hover:text-white hover:bg-surface'
            }`}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="flex items-center justify-center py-20 text-muted font-mono text-xs">
          <span className="w-4 h-4 border-2 border-lime border-t-transparent rounded-full animate-spin mr-2" />
          Loading telemetry data...
        </div>
      )}

      {/* Error state */}
      {error && !isLoading && (
        <div className="bg-rose-950/40 border border-rose-500/50 rounded-xl p-4 text-xs font-mono text-rose-300">
          {error}
        </div>
      )}

      {/* Tab Panels */}
      {!isLoading && !error && (
        <>
          {activeTab === 'overview' && renderOverviewTab()}
          {activeTab === 'writing' && renderWritingTab()}
          {activeTab === 'typing' && renderTypingTab()}
          {activeTab === 'keyboard' && <KeyboardHeatmap data={heatmap} />}
          {activeTab === 'multiplayer' && renderMultiplayerTab()}
          {activeTab === 'recommendations' && <RecommendationCards recommendations={recommendations} />}
          {activeTab === 'history' && <ReplayTimeline sessions={history} />}
        </>
      )}
    </div>
  );
}
