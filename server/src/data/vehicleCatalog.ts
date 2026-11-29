/**
 * Wordpace Vehicle Catalog — Phase 7
 *
 * Defines all available vehicles. Vehicles are purely cosmetic — they provide
 * zero competitive advantage. Unlock requirements are based on player level only.
 *
 * All vehicles use procedural geometry built on the existing SportsCarModel.
 * No proprietary third-party assets are included.
 */

export type VehicleRarity = 'starter' | 'street' | 'sport' | 'elite' | 'legendary' | 'ultimate'

export interface VehicleDefinition {
  /** Stable lowercase identifier — never changes after release */
  readonly id: string
  /** Display name shown in UI */
  readonly name: string
  /** Short marketing tagline */
  readonly tagline: string
  readonly rarity: VehicleRarity
  /** Minimum player level required to unlock */
  readonly unlockLevel: number
  /** Body color applied to base SportsCarModel */
  readonly defaultBodyColor: string
  /** Accent/trim colour used for livery stripe and wing */
  readonly accentColor: string
  /** Metalness factor for body paint (0–1) */
  readonly metalness: number
  /** Roughness factor for body paint (0–1) */
  readonly roughness: number
  /** Body shape variant: controls visual proportions */
  readonly bodyVariant: 'compact' | 'wide' | 'low' | 'aggressive' | 'sleek' | 'apex'
  /** Number of rear-wing uprights */
  readonly wingStyle: 'standard' | 'double' | 'swan-neck' | 'none'
  /** Exhaust configuration */
  readonly exhaustCount: 2 | 4
  /** Marketing description */
  readonly description: string
}

export const VEHICLE_CATALOG: readonly VehicleDefinition[] = [
  {
    id: 'strike',
    name: 'STRIKE',
    tagline: 'Where every word counts.',
    rarity: 'starter',
    unlockLevel: 1,
    defaultBodyColor: '#1C1C1F',
    accentColor: '#C6F432',
    metalness: 0.75,
    roughness: 0.3,
    bodyVariant: 'compact',
    wingStyle: 'standard',
    exhaustCount: 2,
    description:
      'The STRIKE is your entry into the arena — stripped back, purpose-built, and hungry. No distractions. Pure intent.',
  },
  {
    id: 'vortex',
    name: 'VORTEX',
    tagline: 'Command the current.',
    rarity: 'street',
    unlockLevel: 5,
    defaultBodyColor: '#0C4A6E',
    accentColor: '#38BDF8',
    metalness: 0.82,
    roughness: 0.22,
    bodyVariant: 'compact',
    wingStyle: 'standard',
    exhaustCount: 2,
    description:
      'Engineered for the street and tuned for the track. The VORTEX cuts through resistance with aerodynamic precision.',
  },
  {
    id: 'inferno',
    name: 'INFERNO',
    tagline: 'Burn the leaderboard.',
    rarity: 'sport',
    unlockLevel: 10,
    defaultBodyColor: '#7F1D1D',
    accentColor: '#F97316',
    metalness: 0.88,
    roughness: 0.18,
    bodyVariant: 'wide',
    wingStyle: 'double',
    exhaustCount: 4,
    description:
      'Raw heat. The INFERNO was forged for drivers who refuse to slow down. Its flame-tuned finish demands respect on every circuit.',
  },
  {
    id: 'phantom',
    name: 'PHANTOM',
    tagline: 'Invisible until it matters.',
    rarity: 'elite',
    unlockLevel: 20,
    defaultBodyColor: '#1E1B4B',
    accentColor: '#A78BFA',
    metalness: 0.92,
    roughness: 0.12,
    bodyVariant: 'low',
    wingStyle: 'swan-neck',
    exhaustCount: 2,
    description:
      'Whisper-quiet profile, lethal velocity. The PHANTOM appears from nowhere and disappears before the echo fades.',
  },
  {
    id: 'nexus',
    name: 'NEXUS',
    tagline: 'The connection is the weapon.',
    rarity: 'legendary',
    unlockLevel: 35,
    defaultBodyColor: '#064E3B',
    accentColor: '#10B981',
    metalness: 0.95,
    roughness: 0.08,
    bodyVariant: 'aggressive',
    wingStyle: 'double',
    exhaustCount: 4,
    description:
      'The NEXUS connects every system into one coherent, devastating whole. At Level 35 you have earned the right to drive it.',
  },
  {
    id: 'apex',
    name: 'APEX',
    tagline: 'Nothing beyond this.',
    rarity: 'ultimate',
    unlockLevel: 50,
    defaultBodyColor: '#0F0F0F',
    accentColor: '#FCD34D',
    metalness: 0.98,
    roughness: 0.04,
    bodyVariant: 'apex',
    wingStyle: 'swan-neck',
    exhaustCount: 4,
    description:
      'The APEX is the final form. Reserved for Wordpace drivers who have reached the absolute summit of their craft. Level 50. No compromises.',
  },
] as const

export function getVehicle(id: string): VehicleDefinition | undefined {
  return VEHICLE_CATALOG.find((v) => v.id === id)
}

export function isVehicleUnlocked(vehicleId: string, playerLevel: number): boolean {
  const v = getVehicle(vehicleId)
  if (!v) return false
  return playerLevel >= v.unlockLevel
}

export const DEFAULT_VEHICLE_ID = 'strike'
