/**
 * Wordpace Competitive Leaderboards Page — Phase 8
 *
 * Route: /leaderboards
 */

import { useState, useEffect } from 'react';
import { analyticsApi } from '../features/analytics/services/analyticsApi.js';
import type { LeaderboardEntry } from '../features/analytics/types/analytics.js';
import { DIVISION_THRESHOLDS, type CompetitiveDivision } from '../features/analytics/types/analytics.js';

type LeaderboardType = 'rating' | 'speed' | 'victories' | 'friends';

const LEADERBOARD_TABS: Array<{ id: LeaderboardType; label: string; icon: string }> = [
  { id: 'rating', label: 'Global Rating', icon: '🏆' },
  { id: 'speed', label: 'Top Speed (WPM)', icon: '⚡' },
  { id: 'victories', label: 'Race Victories', icon: '🥇' },
  { id: 'friends', label: 'Friends League', icon: '👥' },
];

export function LeaderboardsPage() {
  const [activeType, setActiveType] = useState<LeaderboardType>('rating');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const PAGE_SIZE = 25;

  useEffect(() => {
    let mounted = true;

    async function loadData() {
      try {
        const data = await analyticsApi.getLeaderboard(activeType, PAGE_SIZE, page * PAGE_SIZE);
        if (mounted) {
          setEntries(data.entries);
          setTotal(data.total);
          setIsLoading(false);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to load leaderboard standings');
          setIsLoading(false);
        }
      }
    }

    loadData();

    return () => {
      mounted = false;
    };
  }, [activeType, page]);

  const getRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <span className="w-7 h-7 rounded-full bg-yellow-400 text-midnight font-bold font-mono text-xs flex items-center justify-center shadow-lg shadow-yellow-400/20">
          1
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="w-7 h-7 rounded-full bg-slate-300 text-midnight font-bold font-mono text-xs flex items-center justify-center shadow-md">
          2
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="w-7 h-7 rounded-full bg-amber-600 text-white font-bold font-mono text-xs flex items-center justify-center shadow-md">
          3
        </span>
      );
    }
    return <span className="font-mono text-sm text-muted">#{rank}</span>;
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="min-h-screen bg-midnight text-white pt-24 pb-16 px-4 md:px-8 max-w-7xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-subtle pb-6">
        <div>
          <div className="text-xs font-mono text-lime uppercase tracking-wider mb-1">
            Global Competition
          </div>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-white">
            Competitive Leaderboards
          </h1>
          <p className="text-sm text-muted mt-1 max-w-2xl">
            Live rankings calibrated by the TYPO Authoritative Elo Rating Engine and verified telemetry.
          </p>
        </div>

        {/* Tab Pills */}
        <div className="flex bg-surface border border-subtle rounded-xl p-1 gap-1 overflow-x-auto self-start md:self-auto">
          {LEADERBOARD_TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setIsLoading(true);
                setError(null);
                setActiveType(t.id);
                setPage(0);
              }}
              className={`px-3 py-1.5 text-xs font-mono rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-all ${
                activeType === t.id
                  ? 'bg-lime text-midnight font-bold shadow-sm'
                  : 'text-muted hover:text-white'
              }`}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Division Scale Guide */}
      <div className="bg-surface/50 border border-subtle rounded-xl p-4 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <span className="text-muted uppercase tracking-wider">Divisions:</span>
        <div className="flex flex-wrap items-center gap-3">
          {(Object.keys(DIVISION_THRESHOLDS) as CompetitiveDivision[]).map((div) => {
            const info = DIVISION_THRESHOLDS[div];
            return (
              <div key={div} className="flex items-center gap-1.5">
                <span className={`font-bold ${info.color}`}>{info.label}</span>
                <span className="text-muted/60 text-[10px]">
                  ({info.min === 0 ? '<800' : info.max === Infinity ? '1800+' : `${info.min}-${info.max.toFixed(0)}`})
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-surface border border-subtle rounded-xl overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="flex items-center justify-center py-24 text-muted font-mono text-xs">
            <span className="w-4 h-4 border-2 border-lime border-t-transparent rounded-full animate-spin mr-2" />
            Loading leaderboards...
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs font-mono text-rose-400">
            {error}
          </div>
        ) : entries.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-surfaceElevated border border-subtle flex items-center justify-center text-lime font-mono text-lg font-bold">
              #1
            </div>
            <h3 className="font-display font-semibold text-white text-base mb-1">
              The competition starts here.
            </h3>
            <p className="text-sm text-muted max-w-sm mx-auto">
              Complete an eligible ranked race to earn your place on the official leaderboard.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-subtle text-xs font-mono text-muted uppercase tracking-wider bg-surfaceElevated/50">
                  <th className="py-3.5 px-4 w-16">Rank</th>
                  <th className="py-3.5 px-4">Racer</th>
                  <th className="py-3.5 px-4">Division</th>
                  <th className="py-3.5 px-4 text-right">
                    {activeType === 'speed' ? 'Top Speed' : 'Rating'}
                  </th>
                  <th className="py-3.5 px-4 text-right">Victories</th>
                  <th className="py-3.5 px-4 text-right">Win Rate</th>
                  <th className="py-3.5 px-4 text-right">Streak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle text-sm">
                {entries.map((entry) => {
                  const divInfo = DIVISION_THRESHOLDS[entry.division] || {
                    label: entry.division,
                    color: 'text-yellow-400',
                  };

                  return (
                    <tr
                      key={entry.userId}
                      className="hover:bg-surfaceElevated/40 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        {getRankBadge(entry.rank)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-surfaceElevated border border-borderMuted flex items-center justify-center text-xs font-mono font-bold text-lime">
                            {entry.username.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-white font-display">
                              {entry.displayName || entry.username}
                            </div>
                            <div className="text-xs text-muted font-mono flex items-center gap-2">
                              <span>@{entry.username}</span>
                              <span className="text-lime text-[10px]">Lvl {entry.level}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-xs font-mono font-bold uppercase bg-midnight border border-borderMuted ${divInfo.color}`}>
                          {divInfo.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-white">
                        {activeType === 'speed'
                          ? `${entry.topSpeedWpm ?? 0} WPM`
                          : Math.round(entry.rating)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-muted">
                        <span className="text-white font-semibold">{entry.rankedVictories}</span> / {entry.rankedRacesCount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-lime font-semibold">
                        {entry.winRate}%
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-muted">
                        {entry.winStreak > 0 ? (
                          <span className="text-amber-400 font-bold">🔥 {entry.winStreak}</span>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-subtle flex items-center justify-between text-xs font-mono">
            <span className="text-muted">
              Showing {page * PAGE_SIZE + 1}–{Math.min(total, (page + 1) * PAGE_SIZE)} of {total} racers
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="px-3 py-1.5 rounded-lg border border-borderMuted bg-surfaceElevated text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-surface"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="px-3 py-1.5 rounded-lg border border-borderMuted bg-surfaceElevated text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-surface"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
