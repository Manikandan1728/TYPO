import { getVehicle } from '../data/vehicleCatalog'
import { getCosmetic } from '../data/cosmeticCatalog'

export interface GarageFallback2DProps {
  readonly vehicleId: string
  readonly bodyPaintId: string
  readonly wheelColorId: string
  readonly liveryId: string
  readonly underglow: string | null
}

export function GarageFallback2D({
  vehicleId,
  bodyPaintId,
  wheelColorId,
  liveryId: _liveryId,
  underglow,
}: GarageFallback2DProps) {
  const vehicle = getVehicle(vehicleId)
  const paint = getCosmetic(bodyPaintId)
  const wheelColor = getCosmetic(wheelColorId)
  const glow = underglow ? getCosmetic(underglow) : null

  const bodyHex = paint?.render.color ?? vehicle?.defaultBodyColor ?? '#1C1C1F'
  const rimHex = wheelColor?.render.color ?? '#E4E4E7'
  const glowHex = glow?.render.emissive ?? 'none'

  return (
    <div className="relative w-full h-full min-h-[420px] bg-[#0B0B0C] rounded-xl flex flex-col items-center justify-center p-8 border border-[#2A2A2E]">
      {/* 2D Vector Schematic Vehicle View */}
      <svg
        viewBox="0 0 500 240"
        className="w-full max-w-[480px] h-auto drop-shadow-2xl"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Underglow Reflection */}
        {glowHex !== 'none' && (
          <ellipse
            cx="250"
            cy="195"
            rx="180"
            ry="25"
            fill={glowHex}
            opacity="0.35"
            filter="blur(16px)"
          />
        )}

        {/* Ground Shadow */}
        <ellipse cx="250" cy="195" rx="190" ry="14" fill="#000000" opacity="0.6" />

        {/* Lower Chassis / Side Skirt */}
        <path
          d="M 80 170 L 420 170 L 400 145 L 100 145 Z"
          fill="#151517"
          stroke="#2A2A2E"
          strokeWidth="2"
        />

        {/* Main Body Aerodynamic Profile */}
        <path
          d="M 70 160 L 110 120 L 190 95 L 310 95 L 390 130 L 435 155 L 420 170 L 80 170 Z"
          fill={bodyHex}
          stroke="#2A2A2E"
          strokeWidth="3"
        />

        {/* Cabin Glass / Greenhouse */}
        <path
          d="M 195 98 L 240 70 L 305 70 L 335 98 Z"
          fill="#09090B"
          stroke="#3F3F46"
          strokeWidth="2"
          opacity="0.9"
        />

        {/* Rear GT Wing */}
        <path d="M 395 105 L 400 135 M 420 105 L 422 135" stroke="#18181B" strokeWidth="4" />
        <rect
          x="385"
          y="100"
          width="48"
          height="8"
          rx="2"
          fill={vehicle?.accentColor ?? '#C6F432'}
        />

        {/* Front Splitter */}
        <rect x="55" y="165" width="30" height="5" rx="1" fill="#18181B" />

        {/* Front Headlight */}
        <polygon points="75,150 90,146 88,155 74,158" fill="#FFFFFF" opacity="0.9" />

        {/* Rear LED Light Bar */}
        <rect x="426" y="146" width="6" height="12" rx="1" fill="#EF4444" />

        {/* Wheels */}
        {/* Front Wheel */}
        <circle cx="140" cy="170" r="32" fill="#18181B" stroke="#27272A" strokeWidth="4" />
        <circle cx="140" cy="170" r="20" fill={rimHex} stroke="#71717A" strokeWidth="2" />
        <circle cx="140" cy="170" r="6" fill="#C6F432" />

        {/* Rear Wheel */}
        <circle cx="360" cy="170" r="32" fill="#18181B" stroke="#27272A" strokeWidth="4" />
        <circle cx="360" cy="170" r="20" fill={rimHex} stroke="#71717A" strokeWidth="2" />
        <circle cx="360" cy="170" r="6" fill="#C6F432" />
      </svg>

      <div className="mt-4 flex items-center gap-3">
        <span className="text-xs font-mono uppercase tracking-wider text-[#999999]">
          2D Sprint Schematic Mode
        </span>
        <span className="text-[11px] text-[#C6F432] bg-[#C6F432]/10 px-2 py-0.5 rounded border border-[#C6F432]/20 font-mono">
          {vehicle?.name ?? 'VEHICLE'}
        </span>
      </div>
    </div>
  )
}
