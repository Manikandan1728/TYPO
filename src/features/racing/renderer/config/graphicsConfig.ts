export type GraphicsPreset = 'low' | 'medium' | 'high' | 'ultra' | 'auto'

export type CameraMode = 'isometric' | 'chase' | 'overhead' | 'cinematic'

export interface GraphicsSettings {
  readonly preset: GraphicsPreset
  readonly shadows: boolean
  readonly particles: boolean
  readonly postprocessing: boolean
  readonly dpr: number // Device pixel ratio cap (e.g. 1.0, 1.5, 2.0)
  readonly reflections: boolean
  readonly reducedMotion: boolean
}

export interface AudioSettings {
  readonly masterVolume: number // 0.0 to 1.0
  readonly engineVolume: number
  readonly effectsVolume: number
  readonly muted: boolean
}

const TYPO_GRAPHICS_STORAGE_KEY = 'typo:graphics_settings'
const LEGACY_GRAPHICS_STORAGE_KEY = 'wordpace:graphics_settings'

const TYPO_AUDIO_STORAGE_KEY = 'typo:audio_settings'
const LEGACY_AUDIO_STORAGE_KEY = 'wordpace:audio_settings'

export const DEFAULT_GRAPHICS_SETTINGS: GraphicsSettings = {
  preset: 'high',
  shadows: true,
  particles: true,
  postprocessing: true,
  dpr: 1.5,
  reflections: true,
  reducedMotion: false,
}

export const PRESET_CONFIGS: Record<Exclude<GraphicsPreset, 'auto'>, GraphicsSettings> = {
  low: {
    preset: 'low',
    shadows: false,
    particles: false,
    postprocessing: false,
    dpr: 1.0,
    reflections: false,
    reducedMotion: false,
  },
  medium: {
    preset: 'medium',
    shadows: true,
    particles: true,
    postprocessing: false,
    dpr: 1.25,
    reflections: false,
    reducedMotion: false,
  },
  high: {
    preset: 'high',
    shadows: true,
    particles: true,
    postprocessing: true,
    dpr: 1.5,
    reflections: true,
    reducedMotion: false,
  },
  ultra: {
    preset: 'ultra',
    shadows: true,
    particles: true,
    postprocessing: true,
    dpr: 2.0,
    reflections: true,
    reducedMotion: false,
  },
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  masterVolume: 0.7,
  engineVolume: 0.8,
  effectsVolume: 0.9,
  muted: false,
}

export function loadGraphicsSettings(): GraphicsSettings {
  try {
    const raw = localStorage.getItem(TYPO_GRAPHICS_STORAGE_KEY) || localStorage.getItem(LEGACY_GRAPHICS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return { ...DEFAULT_GRAPHICS_SETTINGS, ...parsed }
    }
  } catch (err) {
    console.warn('Failed to load graphics settings from storage', err)
  }
  return DEFAULT_GRAPHICS_SETTINGS
}

export function saveGraphicsSettings(settings: GraphicsSettings): void {
  try {
    localStorage.setItem(TYPO_GRAPHICS_STORAGE_KEY, JSON.stringify(settings))
    localStorage.setItem(LEGACY_GRAPHICS_STORAGE_KEY, JSON.stringify(settings))
  } catch (err) {
    console.warn('Failed to persist graphics settings', err)
  }
}

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(TYPO_AUDIO_STORAGE_KEY) || localStorage.getItem(LEGACY_AUDIO_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return { ...DEFAULT_AUDIO_SETTINGS, ...parsed }
    }
  } catch (err) {
    console.warn('Failed to load audio settings from storage', err)
  }
  return DEFAULT_AUDIO_SETTINGS
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(TYPO_AUDIO_STORAGE_KEY, JSON.stringify(settings))
    localStorage.setItem(LEGACY_AUDIO_STORAGE_KEY, JSON.stringify(settings))
  } catch (err) {
    console.warn('Failed to persist audio settings', err)
  }
}
