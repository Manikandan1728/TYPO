import type { ArenaCriterionResult } from './types'

interface ArenaRadarChartProps {
  criteria: ArenaCriterionResult[]
  size?: number
}

export function ArenaRadarChart({ criteria, size = 320 }: ArenaRadarChartProps) {
  if (!criteria || criteria.length === 0) return null

  const center = size / 2
  const radius = (size / 2) - 45
  const count = criteria.length

  const getCoordinates = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2
    const r = (value / 100) * radius
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
    }
  }

  // Grid levels (25, 50, 75, 100%)
  const levels = [25, 50, 75, 100]

  const points = criteria
    .map((c, i) => {
      const { x, y } = getCoordinates(i, c.scorePercentage)
      return `${x},${y}`
    })
    .join(' ')

  return (
    <div className="flex flex-col items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
      >
        {/* Concentric grid polygons */}
        {levels.map((lvl) => {
          const gridPoints = Array.from({ length: count }, (_, i) => {
            const { x, y } = getCoordinates(i, lvl)
            return `${x},${y}`
          }).join(' ')

          return (
            <g key={lvl}>
              <polygon
                points={gridPoints}
                fill="none"
                stroke="#27272a"
                strokeWidth={lvl === 100 ? '1.5' : '1'}
                strokeDasharray={lvl === 100 ? undefined : '2,2'}
              />
              {/* Level percentage label on the top spoke */}
              <text
                x={center}
                y={center - (lvl / 100) * radius - 2}
                textAnchor="middle"
                className="fill-muted/50 font-mono text-[8px]"
              >
                {lvl}%
              </text>
            </g>
          )
        })}

        {/* Axis spokes */}
        {criteria.map((_, i) => {
          const { x, y } = getCoordinates(i, 100)
          return (
            <line
              key={i}
              x1={center}
              y1={center}
              x2={x}
              y2={y}
              stroke="#27272a"
              strokeWidth="1"
            />
          )
        })}

        {/* Data polygon */}
        <polygon
          points={points}
          fill="rgba(198, 244, 50, 0.2)"
          stroke="#C6F432"
          strokeWidth="2.5"
          className="transition-all duration-500 ease-out"
        />

        {/* Data points and labels */}
        {criteria.map((c, i) => {
          const pt = getCoordinates(i, c.scorePercentage)
          const labelAngle = (Math.PI * 2 * i) / count - Math.PI / 2
          const labelR = radius + 22
          const lx = center + labelR * Math.cos(labelAngle)
          const ly = center + labelR * Math.sin(labelAngle)

          let textAnchor: 'middle' | 'start' | 'end' = 'middle'
          if (Math.cos(labelAngle) > 0.3) textAnchor = 'start'
          else if (Math.cos(labelAngle) < -0.3) textAnchor = 'end'

          return (
            <g key={c.criterion}>
              {/* Vertex dot */}
              <circle
                cx={pt.x}
                cy={pt.y}
                r="4"
                fill="#C6F432"
                stroke="#0B0B0C"
                strokeWidth="1.5"
              />
              {/* Axis Label */}
              <text
                x={lx}
                y={ly}
                textAnchor={textAnchor}
                dominantBaseline="central"
                className="fill-zinc-300 font-mono text-[9px] font-semibold"
              >
                {c.title.split(' ')[0]} ({c.scorePercentage}%)
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
