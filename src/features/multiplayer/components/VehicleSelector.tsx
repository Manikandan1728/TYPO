import type { VehicleAvatarId } from '../types/room.types'
import { VEHICLE_AVATARS } from '../types/room.types'

interface VehicleSelectorProps {
  currentVehicle: VehicleAvatarId
  onSelect: (vehicleId: VehicleAvatarId) => Promise<void>
  disabled?: boolean
}

const VEHICLE_DATA: Record<VehicleAvatarId, { name: string; tag: string; color: string }> = {
  'apex-gt': { name: 'Apex GT', tag: 'Aero-Tuned', color: '#84cc16' },
  'phantom-r': { name: 'Phantom R', tag: 'Stealth Carbon', color: '#06b6d4' },
  'vortex-turbo': { name: 'Vortex Turbo', tag: 'Twin Boost', color: '#f59e0b' },
  'spectre-s': { name: 'Spectre S', tag: 'Track Special', color: '#ec4899' },
  'cyber-sport': { name: 'Cyber Sport', tag: 'Electric Core', color: '#8b5cf6' },
  'midnight-racer': { name: 'Midnight Racer', tag: 'Endurance Pro', color: '#10b981' },
}

export function VehicleSelector({ currentVehicle, onSelect, disabled = false }: VehicleSelectorProps) {
  return (
    <div className="p-4 rounded-xl border border-subtle bg-surface">
      <div className="flex items-center justify-between mb-3">
        <div className="text-xs font-mono uppercase tracking-wider text-muted">Vehicle Livery</div>
        <div className="text-xs font-mono text-lime font-semibold">
          {VEHICLE_DATA[currentVehicle]?.name}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {VEHICLE_AVATARS.map((vId) => {
          const isSelected = vId === currentVehicle
          const info = VEHICLE_DATA[vId]
          return (
            <button
              key={vId}
              type="button"
              data-testid={`vehicle-option-${vId}`}
              disabled={disabled}
              onClick={() => onSelect(vId)}
              className={`p-2.5 rounded-lg border text-left transition-all ${
                isSelected
                  ? 'border-lime bg-lime/10 shadow-sm'
                  : 'border-subtle bg-midnight hover:border-muted/60'
              } disabled:opacity-50`}
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: info.color }}
                />
                <span className="text-xs font-display font-bold text-white truncate">
                  {info.name}
                </span>
              </div>
              <div className="text-[10px] font-mono text-muted mt-1 truncate">{info.tag}</div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
