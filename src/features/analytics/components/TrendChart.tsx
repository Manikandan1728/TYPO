/**
 * Wordpace Trend & Sparkline Visualizer (Phase 8)
 *
 * Lightweight, accessible SVG trend line chart with shaded area gradients.
 */

import { useState } from 'react';

export interface TrendDataPoint {
  label: string;
  value: number;
  secondaryValue?: number;
  meta?: string;
}

interface TrendChartProps {
  data: TrendDataPoint[];
  title?: string;
  height?: number;
  strokeColor?: string;
  fillColor?: string;
  unit?: string;
  emptyMessage?: string;
}

export function TrendChart({
  data,
  title,
  height = 180,
  strokeColor = '#C6F432',
  fillColor = 'rgba(198, 244, 50, 0.15)',
  unit = 'WPM',
  emptyMessage = 'Not enough data points to plot trend',
}: TrendChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data || data.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center h-44 rounded-xl border border-dashed border-subtle bg-surface/40 p-6 text-center">
        <div className="text-sm text-muted">{emptyMessage}</div>
        <div className="text-xs text-muted/60 mt-1">Complete more sessions to reveal progression trajectories.</div>
      </div>
    );
  }

  const values = data.map((d) => d.value);
  const minVal = Math.max(0, Math.min(...values) * 0.85);
  const maxVal = Math.max(...values) * 1.15 || 100;
  const valRange = maxVal - minVal || 1;

  const width = 600;
  const paddingX = 24;
  const paddingY = 20;
  const plotWidth = width - paddingX * 2;
  const plotHeight = height - paddingY * 2;

  const points = data.map((d, i) => {
    const x = paddingX + (i / (data.length - 1)) * plotWidth;
    const y = height - paddingY - ((d.value - minVal) / valRange) * plotHeight;
    return { x, y, data: d };
  });

  const pathD = points.reduce((acc, p, i) => {
    return i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`;

  return (
    <div className="w-full relative">
      {title && (
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs text-muted uppercase tracking-wider font-mono">{title}</div>
          {hoveredIdx !== null && points[hoveredIdx] && (
            <div className="text-xs font-mono text-lime font-bold">
              {points[hoveredIdx].data.label}: {points[hoveredIdx].data.value} {unit}
            </div>
          )}
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        style={{ height }}
      >
        <defs>
          <linearGradient id={`grad-${title || 'chart'}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.3" />
            <stop offset="100%" stopColor={fillColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        <line
          x1={paddingX}
          y1={height - paddingY}
          x2={width - paddingX}
          y2={height - paddingY}
          stroke="rgba(255,255,255,0.08)"
          strokeDasharray="4 4"
        />
        <line
          x1={paddingX}
          y1={paddingY}
          x2={width - paddingX}
          y2={paddingY}
          stroke="rgba(255,255,255,0.08)"
          strokeDasharray="4 4"
        />

        {/* Shaded Area */}
        <path d={areaD} fill={`url(#grad-${title || 'chart'})`} />

        {/* Stroke Line */}
        <path
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data points */}
        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={hoveredIdx === i ? 6 : 3.5}
            fill="#0B0B0C"
            stroke={strokeColor}
            strokeWidth={hoveredIdx === i ? 2.5 : 1.5}
            className="cursor-pointer transition-all"
            onMouseEnter={() => setHoveredIdx(i)}
            onMouseLeave={() => setHoveredIdx(null)}
          />
        ))}
      </svg>
    </div>
  );
}
