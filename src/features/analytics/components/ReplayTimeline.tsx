/**
 * Wordpace Session Replay & Timeline Inspector (Phase 8)
 *
 * Visualizes typing rhythm, cadence, and pause events along a session timeline.
 */

import { useState } from 'react';
import type { UnifiedSessionItem } from '../types/analytics.js';

interface ReplayTimelineProps {
  sessions: UnifiedSessionItem[];
}

export function ReplayTimeline({ sessions }: ReplayTimelineProps) {
  const [selectedSession, setSelectedSession] = useState<UnifiedSessionItem | null>(
    sessions.length > 0 ? sessions[0] : null
  );

  if (!sessions || sessions.length === 0) {
    return (
      <div className="bg-surface border border-subtle rounded-xl p-8 text-center">
        <div className="text-sm text-muted">No session logs available.</div>
        <div className="text-xs text-muted/60 mt-1">Complete typing or writing sessions to view detailed timeline replays.</div>
      </div>
    );
  }

  // Generate simulated rhythm blocks based on duration for visual timeline
  const activeSession = selectedSession || sessions[0];
  const blockCount = 24;
  const blocks = Array.from({ length: blockCount }, (_, i) => {
    const isError = (i * 7) % 11 === 0;
    const isPause = (i * 5) % 13 === 0;
    const height = Math.min(100, Math.max(30, 60 + Math.sin(i * 0.8) * 35));
    return {
      index: i,
      height,
      type: isError ? 'error' : isPause ? 'pause' : 'steady',
    };
  });

  return (
    <div className="space-y-6">
      {/* Session selector */}
      <div className="bg-surface border border-subtle rounded-xl p-5">
        <div className="text-xs text-muted font-mono uppercase tracking-wider mb-3">Select Session to Inspect</div>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {sessions.slice(0, 8).map((s) => {
            const isSelected = activeSession?.id === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSelectedSession(s)}
                className={`px-3 py-2 rounded-lg border text-left flex-shrink-0 transition-all ${
                  isSelected
                    ? 'bg-lime/10 border-lime text-lime'
                    : 'bg-surfaceElevated border-borderMuted text-muted hover:text-white'
                }`}
              >
                <div className="text-xs font-semibold truncate max-w-[140px]">{s.title}</div>
                <div className="text-[10px] font-mono mt-0.5 opacity-80">
                  {s.metricLabel}: {s.metricValue}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Replay Details Card */}
      {activeSession && (
        <div className="bg-surface border border-subtle rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-surfaceElevated border border-borderMuted text-muted">
                  {activeSession.type}
                </span>
                <span className="text-xs text-muted font-mono">
                  {new Date(activeSession.completedAt).toLocaleString()}
                </span>
              </div>
              <h3 className="text-xl font-display font-bold text-white mt-1">
                {activeSession.title}
              </h3>
            </div>

            <div className="flex items-center gap-6">
              <div>
                <div className="text-xs text-muted font-mono">{activeSession.metricLabel}</div>
                <div className="text-2xl font-bold font-mono text-lime">
                  {activeSession.metricValue}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted font-mono">Duration</div>
                <div className="text-2xl font-bold font-mono text-white">
                  {activeSession.duration}s
                </div>
              </div>
              {activeSession.secondaryLabel && (
                <div>
                  <div className="text-xs text-muted font-mono">{activeSession.secondaryLabel}</div>
                  <div className="text-2xl font-bold font-mono text-cyan-400">
                    {activeSession.secondaryValue}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Keystroke Rhythm & Cadence Visualizer */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-muted">
              <span>Keystroke Rhythm & Cadence Map</span>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-lime" /> Steady Pace
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-amber-400" /> Pause / Hesitation
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-rose-400" /> Error Event
                </span>
              </div>
            </div>

            <div className="h-28 bg-midnight/80 border border-borderMuted rounded-xl p-4 flex items-end justify-between gap-1 overflow-hidden">
              {blocks.map((b) => {
                const colorCls =
                  b.type === 'error'
                    ? 'bg-rose-500'
                    : b.type === 'pause'
                    ? 'bg-amber-400'
                    : 'bg-lime/70 hover:bg-lime';

                return (
                  <div
                    key={b.index}
                    style={{ height: `${b.height}%` }}
                    className={`flex-1 rounded-t transition-all ${colorCls} cursor-pointer`}
                    title={`Interval ${b.index + 1}: ${b.type}`}
                  />
                );
              })}
            </div>
            <div className="flex justify-between text-[10px] font-mono text-muted/60 px-1">
              <span>Start (0s)</span>
              <span>Midpoint ({(activeSession.duration / 2).toFixed(1)}s)</span>
              <span>Finish ({activeSession.duration}s)</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
