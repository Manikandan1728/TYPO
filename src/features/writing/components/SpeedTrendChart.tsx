import type { SpeedTrendPoint } from '../types/writing.types'

interface SpeedTrendChartProps {
  data: SpeedTrendPoint[]
  height?: number
  className?: string
}

export function SpeedTrendChart({
  data,
  height = 90,
  className = '',
}: SpeedTrendChartProps) {
  if (!data || data.length < 2) {
    return (
      <div
        className={`flex items-center justify-center rounded border border-subtle bg-surface/50 p-4 text-xs text-muted ${className}`}
        style={{ height }}
      >
        <span>Speed trend accumulates as you write...</span>
      </div>
    )
  }

  const wpms = data.map((d) => d.wpm)
  const minWpm = Math.max(0, Math.floor(Math.min(...wpms) * 0.9))
  const maxWpm = Math.max(20, Math.ceil(Math.max(...wpms) * 1.15))
  const range = maxWpm - minWpm || 1

  const width = 360
  const paddingX = 12
  const paddingY = 10
  const chartWidth = width - paddingX * 2
  const chartHeight = height - paddingY * 2

  const points = data.map((point, index) => {
    const x = paddingX + (index / (data.length - 1)) * chartWidth
    const y = paddingY + chartHeight - ((point.wpm - minWpm) / range) * chartHeight
    return { x, y, point }
  })

  const pathD = points.reduce((acc, curr, index) => {
    return `${acc} ${index === 0 ? 'M' : 'L'} ${curr.x.toFixed(1)},${curr.y.toFixed(1)}`
  }, '')

  const lastPoint = points[points.length - 1]

  return (
    <div className={`rounded-lg border border-subtle bg-surface/60 p-3 ${className}`}>
      <div className="mb-2 flex items-center justify-between text-xs text-muted">
        <span className="font-display font-medium uppercase tracking-wider text-muted">
          Speed Trend (WPM)
        </span>
        <span className="font-mono text-lime font-semibold">
          Current: {lastPoint.point.wpm} WPM
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-full w-full overflow-visible"
        aria-label="Speed trend over time"
      >
        {/* Subtle grid line for baseline */}
        <line
          x1={paddingX}
          y1={paddingY + chartHeight}
          x2={width - paddingX}
          y2={paddingY + chartHeight}
          stroke="rgba(255,255,255,0.06)"
          strokeDasharray="2 4"
        />

        {/* Speed Path */}
        <path
          d={pathD}
          fill="none"
          stroke="#C6F432"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Active endpoint dot */}
        <circle
          cx={lastPoint.x}
          cy={lastPoint.y}
          r="3.5"
          fill="#C6F432"
          className="animate-pulse"
        />
      </svg>
      <div className="mt-1 flex justify-between text-[10px] font-mono text-muted/70">
        <span>Start</span>
        <span>{Math.round(lastPoint.point.elapsedSeconds / 60)}m elapsed</span>
      </div>
    </div>
  )
}
