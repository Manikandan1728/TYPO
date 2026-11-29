/**
 * Wordpace Achievement Catalog — Phase 7
 *
 * All achievement unlock criteria are verified server-side.
 * Competitive achievements are only awarded for SERVER_VALIDATED results.
 * Client-reported practice achievements are awarded with server-side eligibility checks.
 *
 * NOTE: AI-generated essay scores are practice band estimates only —
 * they are NOT officially certified exam scores.
 */

export type AchievementCategory =
  | 'writing'
  | 'typing'
  | 'multiplayer'
  | 'progression'
  | 'consistency'

export type AchievementRarity = 'common' | 'rare' | 'epic' | 'legendary'

export interface AchievementDefinition {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly category: AchievementCategory
  readonly rarity: AchievementRarity
  /** Whether this requires server-validated results (vs client-reported practice) */
  readonly requiresServerValidation: boolean
  /** XP bonus awarded on unlock */
  readonly xpBonus: number
  /** Credit bonus awarded on unlock */
  readonly creditBonus: number
  /** Progress target — how many of the tracked thing must be completed */
  readonly progressTarget: number
  /** Display icon identifier */
  readonly iconKey: string
}

export const ACHIEVEMENT_CATALOG: readonly AchievementDefinition[] = [
  // ── Writing ───────────────────────────────────────────────────────
  {
    id: 'first-essay',
    name: 'First Words',
    description: 'Complete your first essay in the Writing Studio.',
    category: 'writing',
    rarity: 'common',
    requiresServerValidation: false,
    xpBonus: 50,
    creditBonus: 25,
    progressTarget: 1,
    iconKey: 'pen',
  },
  {
    id: 'essay-explorer',
    name: 'Essay Explorer',
    description: 'Complete 10 essays across different topics.',
    category: 'writing',
    rarity: 'rare',
    requiresServerValidation: false,
    xpBonus: 150,
    creditBonus: 75,
    progressTarget: 10,
    iconKey: 'scroll',
  },
  {
    id: 'writing-marathon',
    name: 'Writing Marathon',
    description: 'Complete 50 writing sessions.',
    category: 'writing',
    rarity: 'epic',
    requiresServerValidation: false,
    xpBonus: 500,
    creditBonus: 250,
    progressTarget: 50,
    iconKey: 'quill',
  },
  {
    id: 'consistent-writer',
    name: 'Consistent Writer',
    description: 'Complete writing sessions on 7 different days.',
    category: 'writing',
    rarity: 'rare',
    requiresServerValidation: false,
    xpBonus: 200,
    creditBonus: 100,
    progressTarget: 7,
    iconKey: 'calendar',
  },

  // ── Typing ────────────────────────────────────────────────────────
  {
    id: 'first-practice',
    name: 'Race Ready',
    description: 'Complete your first practice typing session.',
    category: 'typing',
    rarity: 'common',
    requiresServerValidation: false,
    xpBonus: 50,
    creditBonus: 25,
    progressTarget: 1,
    iconKey: 'keyboard',
  },
  {
    id: 'wpm-50',
    name: 'Half-Century',
    description: 'Achieve a Correct WPM of 50 or higher in any typing session.',
    category: 'typing',
    rarity: 'common',
    requiresServerValidation: false,
    xpBonus: 100,
    creditBonus: 50,
    progressTarget: 50,
    iconKey: 'speedometer',
  },
  {
    id: 'wpm-75',
    name: 'High Gear',
    description: 'Achieve a Correct WPM of 75 or higher.',
    category: 'typing',
    rarity: 'rare',
    requiresServerValidation: false,
    xpBonus: 200,
    creditBonus: 100,
    progressTarget: 75,
    iconKey: 'speedometer-high',
  },
  {
    id: 'wpm-100',
    name: 'Century Club',
    description: 'Achieve a Correct WPM of 100 or higher.',
    category: 'typing',
    rarity: 'epic',
    requiresServerValidation: false,
    xpBonus: 500,
    creditBonus: 250,
    progressTarget: 100,
    iconKey: 'lightning',
  },
  {
    id: 'accuracy-master',
    name: 'Precision Driver',
    description: 'Complete a typing session with 99% or higher accuracy.',
    category: 'typing',
    rarity: 'epic',
    requiresServerValidation: false,
    xpBonus: 300,
    creditBonus: 150,
    progressTarget: 99,
    iconKey: 'target',
  },

  // ── Multiplayer ───────────────────────────────────────────────────
  {
    id: 'first-race',
    name: 'Starting Grid',
    description: 'Complete your first multiplayer race.',
    category: 'multiplayer',
    rarity: 'common',
    requiresServerValidation: true,
    xpBonus: 100,
    creditBonus: 50,
    progressTarget: 1,
    iconKey: 'flag',
  },
  {
    id: 'first-victory',
    name: 'Victory Lap',
    description: 'Win your first multiplayer race.',
    category: 'multiplayer',
    rarity: 'rare',
    requiresServerValidation: true,
    xpBonus: 250,
    creditBonus: 125,
    progressTarget: 1,
    iconKey: 'trophy',
  },
  {
    id: 'ten-races',
    name: 'Race Veteran',
    description: 'Complete 10 multiplayer races.',
    category: 'multiplayer',
    rarity: 'rare',
    requiresServerValidation: true,
    xpBonus: 300,
    creditBonus: 150,
    progressTarget: 10,
    iconKey: 'wheel',
  },
  {
    id: 'ten-victories',
    name: 'Serial Champion',
    description: 'Win 10 multiplayer races.',
    category: 'multiplayer',
    rarity: 'epic',
    requiresServerValidation: true,
    xpBonus: 750,
    creditBonus: 375,
    progressTarget: 10,
    iconKey: 'crown',
  },
  {
    id: 'comeback',
    name: 'The Comeback',
    description:
      'Win a multiplayer race after being in last place with less than 30% of the passage remaining.',
    category: 'multiplayer',
    rarity: 'legendary',
    requiresServerValidation: true,
    xpBonus: 1000,
    creditBonus: 500,
    progressTarget: 1,
    iconKey: 'rocket',
  },

  // ── Progression ───────────────────────────────────────────────────
  {
    id: 'level-5',
    name: 'Rising Racer',
    description: 'Reach Level 5.',
    category: 'progression',
    rarity: 'common',
    requiresServerValidation: false,
    xpBonus: 0, // XP not awarded for level achievements (avoid compounding)
    creditBonus: 50,
    progressTarget: 5,
    iconKey: 'star',
  },
  {
    id: 'level-10',
    name: 'Seasoned Pilot',
    description: 'Reach Level 10.',
    category: 'progression',
    rarity: 'rare',
    requiresServerValidation: false,
    xpBonus: 0,
    creditBonus: 100,
    progressTarget: 10,
    iconKey: 'star-two',
  },
  {
    id: 'level-20',
    name: 'Elite Status',
    description: 'Reach Level 20.',
    category: 'progression',
    rarity: 'epic',
    requiresServerValidation: false,
    xpBonus: 0,
    creditBonus: 200,
    progressTarget: 20,
    iconKey: 'star-three',
  },
  {
    id: 'first-cosmetic',
    name: 'Dressed for Speed',
    description: 'Purchase or unlock your first cosmetic item.',
    category: 'progression',
    rarity: 'common',
    requiresServerValidation: false,
    xpBonus: 75,
    creditBonus: 0,
    progressTarget: 1,
    iconKey: 'paint',
  },
  {
    id: 'vehicle-collector',
    name: 'Vehicle Collector',
    description: 'Unlock 3 or more vehicles.',
    category: 'progression',
    rarity: 'epic',
    requiresServerValidation: false,
    xpBonus: 500,
    creditBonus: 250,
    progressTarget: 3,
    iconKey: 'garage',
  },

  // ── Consistency ───────────────────────────────────────────────────
  {
    id: 'streak-3',
    name: 'Three in a Row',
    description: 'Complete practice on 3 consecutive days.',
    category: 'consistency',
    rarity: 'common',
    requiresServerValidation: false,
    xpBonus: 100,
    creditBonus: 50,
    progressTarget: 3,
    iconKey: 'streak-3',
  },
  {
    id: 'streak-7',
    name: 'Week Warrior',
    description: 'Complete practice on 7 consecutive days.',
    category: 'consistency',
    rarity: 'rare',
    requiresServerValidation: false,
    xpBonus: 300,
    creditBonus: 150,
    progressTarget: 7,
    iconKey: 'streak-7',
  },
  {
    id: 'streak-30',
    name: 'Iron Routine',
    description: 'Complete practice on 30 consecutive days.',
    category: 'consistency',
    rarity: 'legendary',
    requiresServerValidation: false,
    xpBonus: 1500,
    creditBonus: 750,
    progressTarget: 30,
    iconKey: 'streak-30',
  },
]

export function getAchievement(id: string): AchievementDefinition | undefined {
  return ACHIEVEMENT_CATALOG.find((a) => a.id === id)
}
