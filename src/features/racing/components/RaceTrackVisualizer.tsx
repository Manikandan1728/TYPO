import type { RaceStateSnapshot } from '../types/race.types'

interface RaceTrackVisualizerProps {
  readonly snapshot: RaceStateSnapshot
}

export function RaceTrackVisualizer({ snapshot }: RaceTrackVisualizerProps) {
  const { participants, status, countdownValue } = snapshot

  return (
    <div className="relative w-full rounded-2xl border border-subtle bg-surface p-4 shadow-2xl backdrop-blur-md overflow-hidden">
      {/* Track Header & Live Leaderboard */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle pb-3">
        <div className="flex items-center gap-3">
          <span className="flex h-2.5 w-2.5 rounded-full bg-lime animate-pulse" />
          <span className="font-display text-xs font-semibold uppercase tracking-wider text-white">
            {status === 'countdown'
              ? 'Starting Grid'
              : status === 'finished'
              ? 'Race Complete'
              : 'Grand Prix Track'}
          </span>
          <span className="rounded-full bg-white/5 px-2.5 py-0.5 font-mono text-[11px] text-muted">
            {participants.length} Drivers
          </span>
        </div>

        {/* Live Standings Pill */}
        <div className="flex items-center gap-2 overflow-x-auto text-xs">
          {participants
            .slice()
            .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
            .map((p) => {
              const isFinished = p.status === 'finished'
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] transition-colors ${
                    p.isPlayer
                      ? 'border border-lime/40 bg-lime/10 text-lime font-bold'
                      : 'border border-subtle bg-midnight/60 text-muted'
                  }`}
                >
                  <span className="font-display font-bold">
                    {p.rank ? `${p.rank}` : '-'}
                  </span>
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: p.carColor }}
                  />
                  <span className="truncate max-w-[80px]">{p.name}</span>
                  <span className="text-[10px] opacity-75">
                    {isFinished ? 'FIN' : `${p.currentWpm} WPM`}
                  </span>
                </div>
              )
            })}
        </div>
      </div>

      {/* Track Arena */}
      <div className="relative mt-4 flex flex-col gap-2 rounded-xl bg-midnight/90 p-3 border border-subtle/50">
        {/* Start Line Marking */}
        <div className="absolute left-[70px] top-0 bottom-0 w-0.5 border-r border-dashed border-white/20 z-0 pointer-events-none" />

        {/* Finish Line Checkered Banner */}
        <div
          className="absolute right-6 top-0 bottom-0 w-3 z-0 pointer-events-none opacity-80"
          style={{
            backgroundImage:
              'repeating-conic-gradient(#ffffff 0% 25%, #000000 0% 50%)',
            backgroundPosition: '0 0',
            backgroundSize: '8px 8px',
          }}
        />

        {/* Lanes */}
        {participants.map((p) => {
          // Progress is 0.0 to 1.0. We map it to lane percentage from start line (60px) to finish line (width - 70px)
          const carPositionPercent = Math.min(100, Math.max(0, p.progress * 100))

          return (
            <div
              key={p.id}
              className={`relative flex h-14 w-full items-center rounded-lg px-2 transition-colors ${
                p.isPlayer
                  ? 'bg-surfaceElevated/70 border border-lime/30 shadow-[inset_0_0_12px_rgba(198,244,50,0.06)]'
                  : 'bg-surface/50 border border-subtle/40'
              }`}
            >
              {/* Driver Lane Label */}
              <div className="flex w-16 shrink-0 flex-col pr-2 text-left z-10">
                <div className="flex items-center gap-1">
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: p.carColor }}
                  />
                  <span
                    className={`truncate text-[11px] font-medium ${
                      p.isPlayer ? 'text-lime font-bold' : 'text-white'
                    }`}
                  >
                    {p.name}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-muted">
                  {p.currentWpm} WPM
                </span>
              </div>

              {/* Lane Track Strip */}
              <div className="relative flex-1 h-full flex items-center overflow-hidden">
                {/* Center Road Dash */}
                <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 border-t border-dashed border-white/10" />

                {/* Moving Vehicle */}
                <div
                  className="absolute transition-[left] duration-150 ease-out flex items-center -translate-x-1/2 z-10"
                  style={{
                    left: `calc(40px + ${carPositionPercent * 0.88}%)`,
                  }}
                >
                  {/* Vehicle Body SVG */}
                  <div className="relative group">
                    <svg
                      width="54"
                      height="24"
                      viewBox="0 0 54 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]"
                    >
                      {/* Wheel Hubs */}
                      <rect x="8" y="0" width="8" height="4" rx="1.5" fill="#222" />
                      <rect x="38" y="0" width="8" height="4" rx="1.5" fill="#222" />
                      <rect x="8" y="20" width="8" height="4" rx="1.5" fill="#222" />
                      <rect x="38" y="20" width="8" height="4" rx="1.5" fill="#222" />

                      {/* Aerodynamic Chassis */}
                      <path
                        d="M2 12C2 7.58 5.58 4 10 4H42C47.52 4 52 8.48 52 14C52 16.2 50.2 18 48 18H8C4.68 18 2 15.32 2 12Z"
                        fill={p.carColor}
                      />

                      {/* Cockpit Windshield */}
                      <path
                        d="M20 7H34L39 12H16L20 7Z"
                        fill="#0B0B0C"
                        fillOpacity="0.8"
                      />

                      {/* Headlight Beam */}
                      <circle cx="50" cy="10" r="2" fill="#FFFFFF" />
                      <circle cx="50" cy="15" r="2" fill="#FFFFFF" />

                      {/* Car Number */}
                      <text
                        x="26"
                        y="15"
                        fill="#FFFFFF"
                        fontSize="8"
                        fontWeight="bold"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {p.carNumber}
                      </text>
                    </svg>

                    {/* Boost / Exhaust Flame when racing fast */}
                    {p.status === 'racing' && p.currentWpm > 40 && (
                      <div
                        className="absolute left-[-8px] top-1/2 -translate-y-1/2 h-2 w-3 rounded-full bg-orange-400 blur-[2px] animate-pulse pointer-events-none"
                        style={{
                          boxShadow: '0 0 8px #FF6B00, 0 0 16px #FFB800',
                        }}
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Finish Badge */}
              <div className="w-12 shrink-0 text-right z-10">
                {p.status === 'finished' ? (
                  <span
                    className={`inline-flex items-center justify-center rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      p.rank === 1
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                        : p.rank === 2
                        ? 'bg-slate-300/20 text-slate-200 border border-slate-300/30'
                        : 'bg-white/10 text-muted'
                    }`}
                  >
                    #{p.rank}
                  </span>
                ) : (
                  <span className="font-mono text-[11px] text-muted/60">
                    {Math.round(p.progress * 100)}%
                  </span>
                )}
              </div>
            </div>
          )
        })}

        {/* Countdown Overlay */}
        {status === 'countdown' && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center rounded-xl bg-midnight/80 backdrop-blur-sm">
            <span className="font-display text-6xl font-black text-lime animate-bounce tracking-tighter drop-shadow-[0_0_24px_rgba(198,244,50,0.5)]">
              {countdownValue > 0 ? countdownValue : 'GO!'}
            </span>
            <span className="mt-2 font-display text-xs font-semibold uppercase tracking-widest text-muted">
              Get Ready to Race
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
