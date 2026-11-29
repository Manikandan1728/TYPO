/**
 * Wordpace Cosmetic Catalog — Phase 7
 *
 * Defines all cosmetic items available for vehicle customization.
 * All items are PURELY cosmetic — they have ZERO effect on:
 * - Typing WPM or accuracy
 * - Authoritative cursor position
 * - Race duration, finish timestamps, or rankings
 * - Server-side validation or integrity checks
 *
 * License: All procedural definitions are original Wordpace content.
 * No third-party proprietary game assets are included.
 */

export type CosmeticCategory =
  | 'body-paint'
  | 'livery'
  | 'wheel-style'
  | 'wheel-color'
  | 'underglow'
  | 'exhaust-effect'
  | 'boost-trail'
  | 'smoke-color'

export type CosmeticRarity = 'common' | 'rare' | 'epic' | 'legendary'

export type UnlockMethod = 'starter' | 'purchase' | 'level' | 'achievement'

export interface CosmeticUnlockRequirement {
  method: UnlockMethod
  /** For 'level': minimum player level */
  level?: number
  /** For 'achievement': achievement ID */
  achievementId?: string
  /** Credit cost (0 for free/starter) */
  creditCost: number
}

export interface CosmeticRenderConfig {
  /** Primary color (hex) */
  color?: string
  /** Secondary/accent color (hex) */
  accentColor?: string
  /** Metalness factor 0-1 */
  metalness?: number
  /** Roughness factor 0-1 */
  roughness?: number
  /** Emissive color (hex) for glows */
  emissive?: string
  /** Emissive intensity */
  emissiveIntensity?: number
  /** Pattern type for liveries */
  pattern?: 'stripe' | 'checker' | 'circuit' | 'carbon' | 'flame' | 'stealthy' | 'minimal'
  /** Number of spoke arms for wheel styles */
  spokes?: number
  /** Particle color for effects */
  particleColor?: string
}

export interface CosmeticDefinition {
  /** Stable identifier — never changes after release */
  readonly id: string
  readonly name: string
  readonly category: CosmeticCategory
  readonly rarity: CosmeticRarity
  readonly unlock: CosmeticUnlockRequirement
  /** Vehicle compatibility: undefined = all vehicles */
  readonly compatibleVehicles?: readonly string[]
  readonly render: CosmeticRenderConfig
  readonly description: string
  readonly previewTag: string
}

// ── Body Paints ──────────────────────────────────────────────────────

const BODY_PAINTS: readonly CosmeticDefinition[] = [
  {
    id: 'paint-midnight-black',
    name: 'Midnight Black',
    category: 'body-paint',
    rarity: 'common',
    unlock: { method: 'starter', creditCost: 0 },
    render: { color: '#0F0F0F', metalness: 0.6, roughness: 0.4 },
    description: 'The original. Pure, uncompromising black.',
    previewTag: 'Default',
  },
  {
    id: 'paint-arctic-white',
    name: 'Arctic White',
    category: 'body-paint',
    rarity: 'common',
    unlock: { method: 'purchase', creditCost: 50 },
    render: { color: '#F8F8F8', metalness: 0.5, roughness: 0.35 },
    description: 'Clean, clinical, commanding.',
    previewTag: '50 ⚡',
  },
  {
    id: 'paint-venom-lime',
    name: 'Venom Lime',
    category: 'body-paint',
    rarity: 'common',
    unlock: { method: 'purchase', creditCost: 60 },
    render: { color: '#C6F432', metalness: 0.55, roughness: 0.3 },
    description: "Wordpace's signature tone. Unmistakable.",
    previewTag: '60 ⚡',
  },
  {
    id: 'paint-cobalt-blue',
    name: 'Cobalt Blue',
    category: 'body-paint',
    rarity: 'common',
    unlock: { method: 'purchase', creditCost: 60 },
    render: { color: '#1D4ED8', metalness: 0.6, roughness: 0.28 },
    description: 'Deep, assertive blue. Stand out in every race.',
    previewTag: '60 ⚡',
  },
  {
    id: 'paint-crimson-red',
    name: 'Crimson Red',
    category: 'body-paint',
    rarity: 'rare',
    unlock: { method: 'purchase', creditCost: 90 },
    render: { color: '#DC2626', metalness: 0.72, roughness: 0.2 },
    description: 'The colour of velocity. Race-ready crimson.',
    previewTag: '90 ⚡',
  },
  {
    id: 'paint-stealth-grey',
    name: 'Stealth Grey',
    category: 'body-paint',
    rarity: 'rare',
    unlock: { method: 'purchase', creditCost: 90 },
    render: { color: '#374151', metalness: 0.78, roughness: 0.22 },
    description: 'Military-grade matte grey. Low profile, high threat.',
    previewTag: '90 ⚡',
  },
  {
    id: 'paint-gold-chrome',
    name: 'Gold Chrome',
    category: 'body-paint',
    rarity: 'epic',
    unlock: { method: 'purchase', creditCost: 200 },
    render: { color: '#D97706', metalness: 0.95, roughness: 0.05 },
    description: 'Mirror-polished gold. For drivers who have truly arrived.',
    previewTag: '200 ⚡',
  },
  {
    id: 'paint-void-black',
    name: 'Void Black',
    category: 'body-paint',
    rarity: 'epic',
    unlock: { method: 'purchase', creditCost: 200 },
    render: { color: '#030303', metalness: 0.1, roughness: 0.95 },
    description: 'Absolute matte. Light terminates here.',
    previewTag: '200 ⚡',
  },
  {
    id: 'paint-nebula-purple',
    name: 'Nebula Purple',
    category: 'body-paint',
    rarity: 'legendary',
    unlock: { method: 'level', level: 20, creditCost: 400 },
    render: { color: '#7C3AED', metalness: 0.9, roughness: 0.08, emissive: '#4C1D95', emissiveIntensity: 0.15 },
    description: 'Deep-space iridescent purple. Only the elite can apply it.',
    previewTag: 'Lvl 20 · 400 ⚡',
  },
  {
    id: 'paint-solar-orange',
    name: 'Solar Orange',
    category: 'body-paint',
    rarity: 'legendary',
    unlock: { method: 'level', level: 35, creditCost: 400 },
    render: { color: '#EA580C', metalness: 0.92, roughness: 0.06, emissive: '#C2410C', emissiveIntensity: 0.1 },
    description: 'Radiating heat. Only available once you reach Level 35.',
    previewTag: 'Lvl 35 · 400 ⚡',
  },
]

// ── Liveries ─────────────────────────────────────────────────────────

const LIVERIES: readonly CosmeticDefinition[] = [
  {
    id: 'livery-none',
    name: 'Clean',
    category: 'livery',
    rarity: 'common',
    unlock: { method: 'starter', creditCost: 0 },
    render: { pattern: 'minimal' },
    description: 'No livery overlay. Pure body paint.',
    previewTag: 'Default',
  },
  {
    id: 'livery-center-stripe',
    name: 'Center Stripe',
    category: 'livery',
    rarity: 'common',
    unlock: { method: 'purchase', creditCost: 40 },
    render: { pattern: 'stripe', color: '#FFFFFF' },
    description: 'Classic single-stripe racing livery.',
    previewTag: '40 ⚡',
  },
  {
    id: 'livery-carbon-hood',
    name: 'Carbon Hood',
    category: 'livery',
    rarity: 'rare',
    unlock: { method: 'purchase', creditCost: 100 },
    render: { pattern: 'carbon', color: '#18181B' },
    description: 'Exposed carbon fibre hood. Performance aesthetic.',
    previewTag: '100 ⚡',
  },
  {
    id: 'livery-circuit-pattern',
    name: 'Circuit Board',
    category: 'livery',
    rarity: 'epic',
    unlock: { method: 'purchase', creditCost: 250 },
    render: { pattern: 'circuit', color: '#C6F432', accentColor: '#1C1C1F' },
    description: 'Intricate circuit-trace geometry across the entire body.',
    previewTag: '250 ⚡',
  },
  {
    id: 'livery-flame-side',
    name: 'Flame Side',
    category: 'livery',
    rarity: 'epic',
    unlock: { method: 'level', level: 10, creditCost: 250 },
    render: { pattern: 'flame', color: '#F97316', accentColor: '#FCD34D' },
    description: 'Fire-swept side graphics. Pure aggression.',
    previewTag: 'Lvl 10 · 250 ⚡',
  },
  {
    id: 'livery-stealthy',
    name: 'Ghost Protocol',
    category: 'livery',
    rarity: 'legendary',
    unlock: { method: 'achievement', achievementId: 'ten-victories', creditCost: 500 },
    render: { pattern: 'stealthy', color: '#374151', accentColor: '#000000' },
    description: 'Military stealth livery. Only available to race victors.',
    previewTag: 'Victories · 500 ⚡',
  },
]

// ── Wheel Styles ─────────────────────────────────────────────────────

const WHEEL_STYLES: readonly CosmeticDefinition[] = [
  {
    id: 'wheel-five-spoke',
    name: 'Five Spoke Alloy',
    category: 'wheel-style',
    rarity: 'common',
    unlock: { method: 'starter', creditCost: 0 },
    render: { spokes: 5 },
    description: 'The classic alloy. Clean, balanced and time-tested.',
    previewTag: 'Default',
  },
  {
    id: 'wheel-mesh',
    name: 'Deep Mesh',
    category: 'wheel-style',
    rarity: 'common',
    unlock: { method: 'purchase', creditCost: 70 },
    render: { spokes: 10 },
    description: 'Open mesh face with deep dish profile.',
    previewTag: '70 ⚡',
  },
  {
    id: 'wheel-turbine',
    name: 'Turbine Blade',
    category: 'wheel-style',
    rarity: 'rare',
    unlock: { method: 'purchase', creditCost: 130 },
    render: { spokes: 7 },
    description: 'Swept turbine blade spokes. Aerodynamic sculpture.',
    previewTag: '130 ⚡',
  },
  {
    id: 'wheel-mono-block',
    name: 'Mono Block',
    category: 'wheel-style',
    rarity: 'epic',
    unlock: { method: 'purchase', creditCost: 280 },
    render: { spokes: 3 },
    description: 'Forged mono-block with three structural braces. Minimal, menacing.',
    previewTag: '280 ⚡',
  },
]

// ── Wheel Colors ──────────────────────────────────────────────────────

const WHEEL_COLORS: readonly CosmeticDefinition[] = [
  {
    id: 'wheel-color-chrome',
    name: 'Chrome',
    category: 'wheel-color',
    rarity: 'common',
    unlock: { method: 'starter', creditCost: 0 },
    render: { color: '#E4E4E7', metalness: 0.95, roughness: 0.1 },
    description: 'Mirror-polished chrome.',
    previewTag: 'Default',
  },
  {
    id: 'wheel-color-gunmetal',
    name: 'Gunmetal',
    category: 'wheel-color',
    rarity: 'common',
    unlock: { method: 'purchase', creditCost: 40 },
    render: { color: '#374151', metalness: 0.88, roughness: 0.2 },
    description: 'Dark satin gunmetal.',
    previewTag: '40 ⚡',
  },
  {
    id: 'wheel-color-gold',
    name: 'Gold',
    category: 'wheel-color',
    rarity: 'rare',
    unlock: { method: 'purchase', creditCost: 110 },
    render: { color: '#D97706', metalness: 0.92, roughness: 0.1 },
    description: 'Polished motorsport gold.',
    previewTag: '110 ⚡',
  },
  {
    id: 'wheel-color-lime',
    name: 'Venom Lime',
    category: 'wheel-color',
    rarity: 'rare',
    unlock: { method: 'purchase', creditCost: 110 },
    render: { color: '#C6F432', metalness: 0.7, roughness: 0.25 },
    description: 'Signature Wordpace lime.',
    previewTag: '110 ⚡',
  },
  {
    id: 'wheel-color-carbon',
    name: 'Carbon Black',
    category: 'wheel-color',
    rarity: 'epic',
    unlock: { method: 'purchase', creditCost: 220 },
    render: { color: '#18181B', metalness: 0.3, roughness: 0.8 },
    description: 'Matte carbon. Invisible until the light catches it.',
    previewTag: '220 ⚡',
  },
]

// ── Underglow ─────────────────────────────────────────────────────────

const UNDERGLOW: readonly CosmeticDefinition[] = [
  {
    id: 'underglow-none',
    name: 'No Underglow',
    category: 'underglow',
    rarity: 'common',
    unlock: { method: 'starter', creditCost: 0 },
    render: {},
    description: 'Underglow disabled.',
    previewTag: 'Default',
  },
  {
    id: 'underglow-lime',
    name: 'Venom Glow',
    category: 'underglow',
    rarity: 'rare',
    unlock: { method: 'purchase', creditCost: 150 },
    render: { emissive: '#C6F432', emissiveIntensity: 1.2 },
    description: 'Lime neon wash beneath the chassis.',
    previewTag: '150 ⚡',
  },
  {
    id: 'underglow-blue',
    name: 'Ice Glow',
    category: 'underglow',
    rarity: 'rare',
    unlock: { method: 'purchase', creditCost: 150 },
    render: { emissive: '#38BDF8', emissiveIntensity: 1.2 },
    description: 'Cold electric blue underglow.',
    previewTag: '150 ⚡',
  },
  {
    id: 'underglow-purple',
    name: 'Nebula Pulse',
    category: 'underglow',
    rarity: 'epic',
    unlock: { method: 'level', level: 20, creditCost: 300 },
    render: { emissive: '#7C3AED', emissiveIntensity: 1.5 },
    description: 'Deep violet pulse. The mark of a Level 20 driver.',
    previewTag: 'Lvl 20 · 300 ⚡',
  },
  {
    id: 'underglow-gold',
    name: 'Auric Glow',
    category: 'underglow',
    rarity: 'legendary',
    unlock: { method: 'level', level: 35, creditCost: 500 },
    render: { emissive: '#FCD34D', emissiveIntensity: 1.8 },
    description: 'Gold aura. Only for the seasoned elite.',
    previewTag: 'Lvl 35 · 500 ⚡',
  },
]

// ── Exhaust Effects ───────────────────────────────────────────────────

const EXHAUST_EFFECTS: readonly CosmeticDefinition[] = [
  {
    id: 'exhaust-default',
    name: 'Standard Flame',
    category: 'exhaust-effect',
    rarity: 'common',
    unlock: { method: 'starter', creditCost: 0 },
    render: { particleColor: '#F97316' },
    description: 'The stock exhaust flame. Hot orange bursts.',
    previewTag: 'Default',
  },
  {
    id: 'exhaust-blue-flame',
    name: 'Blue Flame',
    category: 'exhaust-effect',
    rarity: 'rare',
    unlock: { method: 'purchase', creditCost: 160 },
    render: { particleColor: '#38BDF8' },
    description: 'Hydrogen-blue exhaust. Cool, precise, destructive.',
    previewTag: '160 ⚡',
  },
  {
    id: 'exhaust-lime-burst',
    name: 'Venom Burst',
    category: 'exhaust-effect',
    rarity: 'epic',
    unlock: { method: 'purchase', creditCost: 320 },
    render: { particleColor: '#C6F432' },
    description: 'Toxic lime exhaust flame. Signature Wordpace energy.',
    previewTag: '320 ⚡',
  },
  {
    id: 'exhaust-purple-pulse',
    name: 'Dark Matter',
    category: 'exhaust-effect',
    rarity: 'legendary',
    unlock: { method: 'level', level: 35, creditCost: 600 },
    render: { particleColor: '#7C3AED' },
    description: 'Violet dark-matter exhaust. Physics-defying.',
    previewTag: 'Lvl 35 · 600 ⚡',
  },
]

// ── Boost Trails ──────────────────────────────────────────────────────

const BOOST_TRAILS: readonly CosmeticDefinition[] = [
  {
    id: 'trail-default',
    name: 'Standard Sparks',
    category: 'boost-trail',
    rarity: 'common',
    unlock: { method: 'starter', creditCost: 0 },
    render: { particleColor: '#FCD34D' },
    description: 'Golden sparks on boost.',
    previewTag: 'Default',
  },
  {
    id: 'trail-ice',
    name: 'Frost Trail',
    category: 'boost-trail',
    rarity: 'rare',
    unlock: { method: 'purchase', creditCost: 140 },
    render: { particleColor: '#BAE6FD' },
    description: 'Crystalline frost particles streaming behind you.',
    previewTag: '140 ⚡',
  },
  {
    id: 'trail-ember',
    name: 'Ember Stream',
    category: 'boost-trail',
    rarity: 'epic',
    unlock: { method: 'purchase', creditCost: 300 },
    render: { particleColor: '#EF4444' },
    description: 'Burning ember trail. Leave your mark on the asphalt.',
    previewTag: '300 ⚡',
  },
]

// ── Smoke Colors ──────────────────────────────────────────────────────

const SMOKE_COLORS: readonly CosmeticDefinition[] = [
  {
    id: 'smoke-default',
    name: 'White Smoke',
    category: 'smoke-color',
    rarity: 'common',
    unlock: { method: 'starter', creditCost: 0 },
    render: { color: '#F8F8F8' },
    description: 'Standard white tire smoke.',
    previewTag: 'Default',
  },
  {
    id: 'smoke-black',
    name: 'Black Smoke',
    category: 'smoke-color',
    rarity: 'common',
    unlock: { method: 'purchase', creditCost: 50 },
    render: { color: '#374151' },
    description: 'Dark tyre smoke. Dramatic burnout aesthetic.',
    previewTag: '50 ⚡',
  },
  {
    id: 'smoke-lime',
    name: 'Toxic Smoke',
    category: 'smoke-color',
    rarity: 'rare',
    unlock: { method: 'purchase', creditCost: 120 },
    render: { color: '#A3E635' },
    description: 'Lime-tinted smoke. The crowd will remember it.',
    previewTag: '120 ⚡',
  },
]

// ── Master Catalog ────────────────────────────────────────────────────

export const COSMETIC_CATALOG: readonly CosmeticDefinition[] = [
  ...BODY_PAINTS,
  ...LIVERIES,
  ...WHEEL_STYLES,
  ...WHEEL_COLORS,
  ...UNDERGLOW,
  ...EXHAUST_EFFECTS,
  ...BOOST_TRAILS,
  ...SMOKE_COLORS,
]

export function getCosmetic(id: string): CosmeticDefinition | undefined {
  return COSMETIC_CATALOG.find((c) => c.id === id)
}

export function getCosmeticsByCategory(category: CosmeticCategory): readonly CosmeticDefinition[] {
  return COSMETIC_CATALOG.filter((c) => c.category === category)
}

/** Returns the set of cosmetic IDs every new account starts with */
export const STARTER_COSMETIC_IDS: readonly string[] = COSMETIC_CATALOG.filter(
  (c) => c.unlock.method === 'starter',
).map((c) => c.id)

export interface LoadoutConfig {
  equippedVehicle: string
  bodyPaintId: string
  wheelStyleId: string
  wheelColorId: string
  liveryId: string
  underglow: string | null
  exhaustEffectId: string | null
  boostTrailId: string | null
  smokeColorId: string | null
}

/** Default loadout applied to every new account */
export const DEFAULT_LOADOUT: LoadoutConfig = {
  equippedVehicle: 'strike',
  bodyPaintId: 'paint-midnight-black',
  wheelStyleId: 'wheel-five-spoke',
  wheelColorId: 'wheel-color-chrome',
  liveryId: 'livery-none',
  underglow: null,
  exhaustEffectId: null,
  boostTrailId: null,
  smokeColorId: null,
}
