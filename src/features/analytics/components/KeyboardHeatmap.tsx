/**
 * Wordpace Interactive Keyboard Heatmap (Phase 8)
 *
 * Visualizes per-key typing accuracy and error distributions across the QWERTY keyboard layout.
 */

import { useState } from 'react';
import type { KeyboardHeatmapData } from '../types/analytics.js';

interface KeyboardHeatmapProps {
  data: KeyboardHeatmapData | null;
}

interface KeyDefinition {
  label: string;
  char: string;
  width?: string;
  isSpecial?: boolean;
}

const KEYBOARD_ROWS: KeyDefinition[][] = [
  [
    { label: '`', char: '`' },
    { label: '1', char: '1' },
    { label: '2', char: '2' },
    { label: '3', char: '3' },
    { label: '4', char: '4' },
    { label: '5', char: '5' },
    { label: '6', char: '6' },
    { label: '7', char: '7' },
    { label: '8', char: '8' },
    { label: '9', char: '9' },
    { label: '0', char: '0' },
    { label: '-', char: '-' },
    { label: '=', char: '=' },
    { label: 'Bksp', char: '', width: 'w-16', isSpecial: true },
  ],
  [
    { label: 'Tab', char: '', width: 'w-14', isSpecial: true },
    { label: 'Q', char: 'q' },
    { label: 'W', char: 'w' },
    { label: 'E', char: 'e' },
    { label: 'R', char: 'r' },
    { label: 'T', char: 't' },
    { label: 'Y', char: 'y' },
    { label: 'U', char: 'u' },
    { label: 'I', char: 'i' },
    { label: 'O', char: 'o' },
    { label: 'P', char: 'p' },
    { label: '[', char: '[' },
    { label: ']', char: ']' },
    { label: '\\', char: '\\' },
  ],
  [
    { label: 'Caps', char: '', width: 'w-16', isSpecial: true },
    { label: 'A', char: 'a' },
    { label: 'S', char: 's' },
    { label: 'D', char: 'd' },
    { label: 'F', char: 'f' },
    { label: 'G', char: 'g' },
    { label: 'H', char: 'h' },
    { label: 'J', char: 'j' },
    { label: 'K', char: 'k' },
    { label: 'L', char: 'l' },
    { label: ';', char: ';' },
    { label: "'", char: "'" },
    { label: 'Enter', char: '', width: 'w-20', isSpecial: true },
  ],
  [
    { label: 'Shift', char: '', width: 'w-20', isSpecial: true },
    { label: 'Z', char: 'z' },
    { label: 'X', char: 'x' },
    { label: 'C', char: 'c' },
    { label: 'V', char: 'v' },
    { label: 'B', char: 'b' },
    { label: 'N', char: 'n' },
    { label: 'M', char: 'm' },
    { label: ',', char: ',' },
    { label: '.', char: '.' },
    { label: '/', char: '/' },
    { label: 'Shift', char: '', width: 'w-20', isSpecial: true },
  ],
  [
    { label: 'Space', char: ' ', width: 'w-72', isSpecial: false },
  ],
];

export function KeyboardHeatmap({ data }: KeyboardHeatmapProps) {
  const [selectedKey, setSelectedKey] = useState<string | null>('e');

  const charMap = new Map<string, { attempts: number; errors: number; errorRate: number; accuracy: number; corrections: number }>();
  if (data?.characters) {
    for (const c of data.characters) {
      charMap.set(c.character.toLowerCase(), c);
      charMap.set(c.character, c);
    }
  }

  const getKeyColor = (char: string) => {
    if (!char) return 'bg-surface border-subtle text-muted/40';
    const stat = charMap.get(char.toLowerCase()) || charMap.get(char);
    if (!stat || stat.attempts === 0) {
      return 'bg-surfaceElevated border-borderMuted text-muted/60 hover:border-muted/50';
    }

    const rate = stat.errorRate;
    if (rate <= 3) return 'bg-emerald-950/60 border-emerald-500/50 text-emerald-400 hover:border-emerald-400';
    if (rate <= 7) return 'bg-lime/10 border-lime/40 text-lime hover:border-lime';
    if (rate <= 14) return 'bg-amber-950/60 border-amber-500/50 text-amber-300 hover:border-amber-400';
    if (rate <= 22) return 'bg-orange-950/60 border-orange-500/50 text-orange-400 hover:border-orange-400';
    return 'bg-rose-950/70 border-rose-500/60 text-rose-400 hover:border-rose-400';
  };

  const selectedStat = selectedKey ? (charMap.get(selectedKey.toLowerCase()) || charMap.get(selectedKey)) : null;

  return (
    <div className="space-y-6">
      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-surface border border-subtle rounded-xl p-4">
          <div className="text-xs text-muted uppercase tracking-wider font-mono">Overall Accuracy</div>
          <div className="text-3xl font-display font-bold text-white mt-1">
            {data?.overallAccuracy ?? 100}%
          </div>
          <div className="text-xs text-muted mt-1">
            {data?.totalKeystrokes.toLocaleString() ?? 0} total strokes
          </div>
        </div>

        <div className="bg-surface border border-subtle rounded-xl p-4">
          <div className="text-xs text-muted uppercase tracking-wider font-mono">Total Recorded Errors</div>
          <div className="text-3xl font-display font-bold text-rose-400 mt-1">
            {data?.totalErrors.toLocaleString() ?? 0}
          </div>
          <div className="text-xs text-muted mt-1">Across all sessions</div>
        </div>

        <div className="bg-surface border border-subtle rounded-xl p-4">
          <div className="text-xs text-muted uppercase tracking-wider font-mono">Weakest Keys (Error Rate)</div>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {data?.weakestKeys && data.weakestKeys.length > 0 ? (
              data.weakestKeys.map((k) => (
                <button
                  key={k}
                  onClick={() => setSelectedKey(k)}
                  className="px-2.5 py-1 text-xs font-mono font-bold uppercase rounded bg-rose-950/80 border border-rose-500/60 text-rose-300 hover:scale-105 transition-all"
                >
                  {k === ' ' ? 'SPACE' : k}
                </button>
              ))
            ) : (
              <span className="text-xs text-muted italic">Insufficient sample data</span>
            )}
          </div>
        </div>

        <div className="bg-surface border border-subtle rounded-xl p-4">
          <div className="text-xs text-muted uppercase tracking-wider font-mono">Strongest Keys (Precision)</div>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {data?.strongestKeys && data.strongestKeys.length > 0 ? (
              data.strongestKeys.map((k) => (
                <button
                  key={k}
                  onClick={() => setSelectedKey(k)}
                  className="px-2.5 py-1 text-xs font-mono font-bold uppercase rounded bg-emerald-950/80 border border-emerald-500/60 text-emerald-300 hover:scale-105 transition-all"
                >
                  {k === ' ' ? 'SPACE' : k}
                </button>
              ))
            ) : (
              <span className="text-xs text-muted italic">Insufficient sample data</span>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Keyboard Visualizer */}
      <div className="bg-surface border border-subtle rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-display font-semibold text-white">QWERTY Performance Heatmap</h3>
            <p className="text-xs text-muted">Click any key to inspect specific keystroke accuracy and error frequency.</p>
          </div>

          {/* Color Legend */}
          <div className="flex items-center gap-3 text-xs font-mono">
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-emerald-950 border border-emerald-500/50" />
              <span className="text-muted">&lt;3%</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-lime/20 border border-lime/40" />
              <span className="text-muted">3-7%</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-amber-950 border border-amber-500/50" />
              <span className="text-muted">7-14%</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-orange-950 border border-orange-500/50" />
              <span className="text-muted">14-22%</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-rose-950 border border-rose-500/60" />
              <span className="text-rose-400">&gt;22%</span>
            </div>
          </div>
        </div>

        {/* Keyboard Chassis */}
        <div className="bg-midnight/70 p-4 rounded-xl border border-borderMuted flex flex-col items-center gap-2 overflow-x-auto">
          {KEYBOARD_ROWS.map((row, rIdx) => (
            <div key={rIdx} className="flex gap-1.5 justify-center w-full">
              {row.map((k, kIdx) => {
                const isSelected = selectedKey?.toLowerCase() === k.char.toLowerCase() && k.char !== '';
                const widthCls = k.width || 'w-10 md:w-11';
                const colorCls = getKeyColor(k.char);

                return (
                  <button
                    key={kIdx}
                    onClick={() => {
                      if (k.char) setSelectedKey(k.char);
                    }}
                    disabled={k.isSpecial}
                    className={`h-11 ${widthCls} rounded-lg border text-sm font-mono font-semibold flex items-center justify-center transition-all ${colorCls} ${
                      isSelected ? 'ring-2 ring-lime ring-offset-2 ring-offset-midnight scale-105 z-10' : ''
                    } ${k.isSpecial ? 'cursor-default opacity-50' : 'cursor-pointer active:scale-95'}`}
                  >
                    {k.label}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Selected Key Details */}
        {selectedKey && (
          <div className="mt-4 p-4 rounded-lg bg-surfaceElevated border border-borderMuted flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-midnight border border-lime flex items-center justify-center text-xl font-mono font-bold text-lime">
                {selectedKey === ' ' ? '␣' : selectedKey.toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-semibold text-white font-display">
                  Key: {selectedKey === ' ' ? 'Spacebar' : `'${selectedKey}'`}
                </div>
                <div className="text-xs text-muted font-mono">
                  {selectedStat ? `${selectedStat.attempts} total strokes recorded` : 'No keystrokes recorded yet'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div>
                <div className="text-xs text-muted font-mono">Accuracy</div>
                <div className="text-lg font-bold text-white font-mono">
                  {selectedStat ? `${selectedStat.accuracy}%` : 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted font-mono">Error Rate</div>
                <div className={`text-lg font-bold font-mono ${selectedStat && selectedStat.errorRate > 10 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {selectedStat ? `${selectedStat.errorRate}%` : '0%'}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted font-mono">Errors Count</div>
                <div className="text-lg font-bold text-rose-400 font-mono">
                  {selectedStat?.errors ?? 0}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted font-mono">Corrections</div>
                <div className="text-lg font-bold text-amber-300 font-mono">
                  {selectedStat?.corrections ?? 0}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
