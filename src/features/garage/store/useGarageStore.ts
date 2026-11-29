import { create } from 'zustand'
import {
  DEFAULT_LOADOUT,
  getCosmetic,
  type CosmeticCategory,
  type CosmeticDefinition,
} from '../data/cosmeticCatalog'
import { getVehicle, isVehicleUnlocked } from '../data/vehicleCatalog'
import { ACHIEVEMENT_CATALOG, type AchievementDefinition } from '../data/achievementCatalog'
import { DAILY_GOALS, type DailyGoalDefinition } from '../data/progressionConfig'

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

export interface ProgressionData {
  level: number
  totalXp: number
  xpInCurrentLevel: number
  xpForNextLevel: number
  progressPercent: number
  credits: number
  practiceStreak: number
  lastPracticeDate: string | null
}

export interface AchievementItem extends AchievementDefinition {
  unlocked: boolean
  unlockedAt: string | null
  currentProgress: number
}

export interface DailyGoalItem extends DailyGoalDefinition {
  completedToday: boolean
}

export interface GarageState {
  // Progression
  progression: ProgressionData
  isLoadingProgression: boolean

  // Inventory & Loadout
  ownedCosmeticIds: string[]
  equippedLoadout: LoadoutConfig
  previewLoadout: LoadoutConfig
  unlockedVehicleIds: string[]
  isSavingLoadout: boolean
  isPurchasing: boolean

  // Achievements & Goals
  achievements: AchievementItem[]
  dailyGoals: DailyGoalItem[]

  // Active UI filters
  selectedCategory: CosmeticCategory | 'vehicle'
  selectedCosmeticId: string | null
  selectedVehicleId: string
  cameraPreset: 'front' | 'rear' | 'side' | 'isometric' | 'cinematic'
  autoRotate: boolean
  use2DFallback: boolean

  // Status message
  feedbackMessage: { text: string; type: 'success' | 'error' | 'info' } | null

  // Actions
  fetchGarageData: () => Promise<void>
  selectCategory: (category: CosmeticCategory | 'vehicle') => void
  selectVehicle: (vehicleId: string) => void
  selectCosmetic: (cosmeticId: string) => void
  previewCosmetic: (cosmetic: CosmeticDefinition) => void
  resetPreview: () => void
  saveLoadout: () => Promise<boolean>
  purchaseCosmetic: (cosmeticId: string) => Promise<boolean>
  setCameraPreset: (preset: 'front' | 'rear' | 'side' | 'isometric' | 'cinematic') => void
  toggleAutoRotate: () => void
  toggle2DFallback: () => void
  clearFeedback: () => void
}

const INITIAL_PROGRESSION: ProgressionData = {
  level: 1,
  totalXp: 0,
  xpInCurrentLevel: 0,
  xpForNextLevel: 100,
  progressPercent: 0,
  credits: 0,
  practiceStreak: 0,
  lastPracticeDate: null,
}

export const useGarageStore = create<GarageState>((set, get) => ({
  progression: INITIAL_PROGRESSION,
  isLoadingProgression: false,

  ownedCosmeticIds: ['paint-midnight-black', 'livery-none', 'wheel-five-spoke', 'wheel-color-chrome', 'underglow-none', 'exhaust-default', 'trail-default', 'smoke-default'],
  equippedLoadout: { ...DEFAULT_LOADOUT },
  previewLoadout: { ...DEFAULT_LOADOUT },
  unlockedVehicleIds: ['strike'],
  isSavingLoadout: false,
  isPurchasing: false,

  achievements: ACHIEVEMENT_CATALOG.map((a) => ({
    ...a,
    unlocked: false,
    unlockedAt: null,
    currentProgress: 0,
  })),
  dailyGoals: DAILY_GOALS.map((g) => ({
    ...g,
    completedToday: false,
  })),

  selectedCategory: 'body-paint',
  selectedCosmeticId: 'paint-midnight-black',
  selectedVehicleId: 'strike',
  cameraPreset: 'isometric',
  autoRotate: false,
  use2DFallback: false,

  feedbackMessage: null,

  fetchGarageData: async () => {
    set({ isLoadingProgression: true })
    try {
      const [progRes, invRes, achRes, goalRes] = await Promise.allSettled([
        fetch('/api/v1/garage/progression', { credentials: 'include' }),
        fetch('/api/v1/garage/inventory', { credentials: 'include' }),
        fetch('/api/v1/garage/achievements', { credentials: 'include' }),
        fetch('/api/v1/garage/goals/today', { credentials: 'include' }),
      ])

      if (progRes.status === 'fulfilled' && progRes.value.ok) {
        const data = await progRes.value.json()
        if (data.progression) {
          set({ progression: data.progression })
        }
      }

      if (invRes.status === 'fulfilled' && invRes.value.ok) {
        const data = await invRes.value.json()
        if (data.inventory) {
          const loadout = data.inventory.loadout ?? DEFAULT_LOADOUT
          set({
            ownedCosmeticIds: data.inventory.ownedCosmeticIds ?? [],
            equippedLoadout: loadout,
            previewLoadout: loadout,
            unlockedVehicleIds: data.inventory.unlockedVehicleIds ?? ['strike'],
            selectedVehicleId: loadout.equippedVehicle ?? 'strike',
          })
        }
      }

      if (achRes.status === 'fulfilled' && achRes.value.ok) {
        const data = await achRes.value.json()
        if (data.achievements) {
          set({ achievements: data.achievements })
        }
      }

      if (goalRes.status === 'fulfilled' && goalRes.value.ok) {
        const data = await goalRes.value.json()
        if (data.goals) {
          set({ dailyGoals: data.goals })
        }
      }
    } catch (err) {
      console.warn('[GarageStore] fetch error:', err)
    } finally {
      set({ isLoadingProgression: false })
    }
  },

  selectCategory: (category) => {
    set({ selectedCategory: category, selectedCosmeticId: null })
  },

  selectVehicle: (vehicleId) => {
    const { progression } = get()
    const unlocked = isVehicleUnlocked(vehicleId, progression.level)
    set((state) => ({
      selectedVehicleId: vehicleId,
      previewLoadout: {
        ...state.previewLoadout,
        equippedVehicle: vehicleId,
      },
      feedbackMessage: unlocked
        ? null
        : {
            text: `Vehicle locked. Requires Level ${getVehicle(vehicleId)?.unlockLevel ?? '?'}.`,
            type: 'info',
          },
    }))
  },

  selectCosmetic: (cosmeticId) => {
    set({ selectedCosmeticId: cosmeticId })
  },

  previewCosmetic: (cosmetic) => {
    set((state) => {
      const update: Partial<LoadoutConfig> = {}
      switch (cosmetic.category) {
        case 'body-paint':
          update.bodyPaintId = cosmetic.id
          break
        case 'livery':
          update.liveryId = cosmetic.id
          break
        case 'wheel-style':
          update.wheelStyleId = cosmetic.id
          break
        case 'wheel-color':
          update.wheelColorId = cosmetic.id
          break
        case 'underglow':
          update.underglow = cosmetic.id === 'underglow-none' ? null : cosmetic.id
          break
        case 'exhaust-effect':
          update.exhaustEffectId = cosmetic.id === 'exhaust-default' ? null : cosmetic.id
          break
        case 'boost-trail':
          update.boostTrailId = cosmetic.id === 'trail-default' ? null : cosmetic.id
          break
        case 'smoke-color':
          update.smokeColorId = cosmetic.id === 'smoke-default' ? null : cosmetic.id
          break
      }
      return {
        selectedCosmeticId: cosmetic.id,
        previewLoadout: {
          ...state.previewLoadout,
          ...update,
        },
      }
    })
  },

  resetPreview: () => {
    const { equippedLoadout } = get()
    set({
      previewLoadout: { ...equippedLoadout },
      selectedVehicleId: equippedLoadout.equippedVehicle,
      feedbackMessage: { text: 'Preview reset to equipped loadout.', type: 'info' },
    })
  },

  saveLoadout: async () => {
    const { previewLoadout, unlockedVehicleIds } = get()

    // Validate ownership before network call
    if (!unlockedVehicleIds.includes(previewLoadout.equippedVehicle)) {
      set({
        feedbackMessage: { text: 'Equipped vehicle is locked.', type: 'error' },
      })
      return false
    }

    set({ isSavingLoadout: true })
    try {
      const res = await fetch('/api/v1/garage/loadout', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(previewLoadout),
      })

      if (!res.ok) {
        const data = await res.json()
        set({
          feedbackMessage: { text: data.message ?? 'Failed to save loadout', type: 'error' },
          isSavingLoadout: false,
        })
        return false
      }

      set({
        equippedLoadout: { ...previewLoadout },
        feedbackMessage: { text: 'Loadout equipped successfully!', type: 'success' },
        isSavingLoadout: false,
      })
      return true
    } catch {
      set({
        feedbackMessage: { text: 'Network error saving loadout', type: 'error' },
        isSavingLoadout: false,
      })
      return false
    }
  },

  purchaseCosmetic: async (cosmeticId) => {
    set({ isPurchasing: true })
    try {
      const res = await fetch('/api/v1/garage/cosmetics/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ cosmeticId }),
      })

      const data = await res.json()
      if (!res.ok) {
        set({
          feedbackMessage: { text: data.message ?? 'Purchase failed', type: 'error' },
          isPurchasing: false,
        })
        return false
      }

      // Update local state
      const purchase = data.purchase
      set((state) => ({
        ownedCosmeticIds: [...state.ownedCosmeticIds, cosmeticId],
        progression: {
          ...state.progression,
          credits: purchase.newCreditBalance,
        },
        feedbackMessage: {
          text: `Purchased ${getCosmetic(cosmeticId)?.name}!`,
          type: 'success',
        },
        isPurchasing: false,
      }))
      return true
    } catch {
      set({
        feedbackMessage: { text: 'Network error processing purchase', type: 'error' },
        isPurchasing: false,
      })
      return false
    }
  },

  setCameraPreset: (preset) => set({ cameraPreset: preset }),
  toggleAutoRotate: () => set((state) => ({ autoRotate: !state.autoRotate })),
  toggle2DFallback: () => set((state) => ({ use2DFallback: !state.use2DFallback })),
  clearFeedback: () => set({ feedbackMessage: null }),
}))
