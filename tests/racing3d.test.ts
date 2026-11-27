import { describe, expect, it } from 'vitest'
import {
  mapLaneToX,
  mapProgressToZ,
  calculateWheelRotation,
  calculatePitchAngle,
  lerp,
  TRACK_CONSTANTS,
} from '../src/features/racing/renderer/utils/coordinateMapping'
import {
  DEFAULT_GRAPHICS_SETTINGS,
  DEFAULT_AUDIO_SETTINGS,
  PRESET_CONFIGS,
  loadGraphicsSettings,
  saveGraphicsSettings,
} from '../src/features/racing/renderer/config/graphicsConfig'
import { isWebGLAvailable } from '../src/features/racing/renderer/utils/webglDetection'
import { RaceAudioManager } from '../src/features/racing/renderer/audio/RaceAudioManager'
import {
  initializeRace,
  setCountdownStep,
  tickRace,
  updatePlayerProgress,
} from '../src/features/racing/engine/raceEngine'

describe('3D Racing Coordinate Mapping & Utilities', () => {
  it('maps lane indices 0 through 4 to correct 3D world X coordinates', () => {
    expect(mapLaneToX(0)).toBe(-7.0) // Player lane
    expect(mapLaneToX(1)).toBe(-3.5)
    expect(mapLaneToX(2)).toBe(0.0)
    expect(mapLaneToX(3)).toBe(3.5)
    expect(mapLaneToX(4)).toBe(7.0)

    // Out-of-bounds lanes clamp safely
    expect(mapLaneToX(-1)).toBe(-7.0)
    expect(mapLaneToX(10)).toBe(7.0)
  })

  it('maps normalized progress to world Z coordinates from start line to finish line', () => {
    expect(mapProgressToZ(0)).toBe(0) // Start line
    expect(mapProgressToZ(0.5)).toBe(-60) // Mid track
    expect(mapProgressToZ(1.0)).toBe(TRACK_CONSTANTS.FINISH_Z) // Finish line

    // Clamps progress outside [0, 1]
    expect(mapProgressToZ(-0.2)).toBe(0)
    expect(mapProgressToZ(1.5)).toBe(TRACK_CONSTANTS.FINISH_Z)
  })

  it('calculates wheel rotation in radians from distance traveled', () => {
    // 1 full wheel revolution = 2 * PI * radius = 2 * PI * 0.35 = 2.199m
    const oneRevDistance = Math.PI * 2 * TRACK_CONSTANTS.WHEEL_RADIUS
    expect(calculateWheelRotation(0)).toBe(0)
    expect(calculateWheelRotation(oneRevDistance)).toBeCloseTo(0, 1)

    // Half revolution
    expect(calculateWheelRotation(oneRevDistance / 2)).toBeCloseTo(Math.PI, 1)
  })

  it('calculates subtle chassis pitch angle for acceleration and braking', () => {
    // Acceleration -> negative pitch (squat)
    expect(calculatePitchAngle(10)).toBeLessThan(0)

    // Braking / deceleration -> positive pitch (dive)
    expect(calculatePitchAngle(-10)).toBeGreaterThan(0)

    // Pitch clamped within safe realistic bounds
    expect(calculatePitchAngle(100)).toBeGreaterThanOrEqual(-0.04)
    expect(calculatePitchAngle(-100)).toBeLessThanOrEqual(0.05)
  })

  it('performs frame-rate independent linear interpolation', () => {
    const current = 0
    const target = 100
    const next30fps = lerp(current, target, 5, 1 / 30)
    const next60fps = lerp(current, target, 5, 1 / 60)

    expect(next30fps).toBeGreaterThan(0)
    expect(next30fps).toBeLessThan(target)
    expect(next60fps).toBeLessThan(next30fps) // Smaller step at higher FPS
  })
})

describe('Graphics Presets and Audio Settings', () => {
  it('defines distinct configuration profiles for all graphics presets', () => {
    expect(PRESET_CONFIGS.low.shadows).toBe(false)
    expect(PRESET_CONFIGS.low.particles).toBe(false)
    expect(PRESET_CONFIGS.low.dpr).toBe(1.0)

    expect(PRESET_CONFIGS.medium.shadows).toBe(true)
    expect(PRESET_CONFIGS.medium.particles).toBe(true)

    expect(PRESET_CONFIGS.high.shadows).toBe(true)
    expect(PRESET_CONFIGS.high.postprocessing).toBe(true)
    expect(PRESET_CONFIGS.high.dpr).toBe(1.5)

    expect(PRESET_CONFIGS.ultra.dpr).toBe(2.0)
  })

  it('persists and loads graphics settings safely', () => {
    saveGraphicsSettings({
      ...DEFAULT_GRAPHICS_SETTINGS,
      preset: 'ultra',
    })
    const loaded = loadGraphicsSettings()
    expect(loaded.preset).toBe('ultra')
  })

  it('manages Web Audio synthesizer lifecycle safely', () => {
    const manager = new RaceAudioManager(DEFAULT_AUDIO_SETTINGS)
    expect(manager).toBeDefined()

    // Test sound triggers without crashing in headless/test environments
    expect(() => {
      manager.playCountdownBeep(false)
      manager.playCountdownBeep(true)
      manager.playExhaustPop()
      manager.playTypingMistake()
      manager.playVictoryFanfare()
      manager.setEngineThrottle(0.8)
      manager.dispose()
    }).not.toThrow()
  })

  it('detects WebGL availability safely in any environment', () => {
    const available = isWebGLAvailable()
    expect(typeof available).toBe('boolean')
  })
})

describe('Gameplay and Frame-Rate Invariance Integrity', () => {
  it('produces identical logical race outcomes regardless of simulation tick rate', () => {
    // Run race simulation A at 30 FPS steps (0.0333s)
    let { context: simA } = initializeRace({
      raceId: 'race-fps-30',
      passageLengthChars: 150,
      difficulty: 'pro',
      opponentCount: 3,
    })
    simA.snapshot = setCountdownStep(simA.snapshot, 0)

    // Run race simulation B at 120 FPS steps (0.00833s)
    let { context: simB } = initializeRace({
      raceId: 'race-fps-120',
      passageLengthChars: 150,
      difficulty: 'pro',
      opponentCount: 3,
    })
    simB.snapshot = setCountdownStep(simB.snapshot, 0)

    const totalSeconds = 2.0
    const deltaA = 0.05 // 20 FPS step
    const stepsA = Math.round(totalSeconds / deltaA)
    for (let i = 0; i < stepsA; i++) {
      simA = tickRace(simA, deltaA)
      simA = updatePlayerProgress(simA, ((i + 1) / stepsA) * 0.4, 60, (i + 1) * deltaA)
    }

    const deltaB = 0.01 // 100 FPS step
    const stepsB = Math.round(totalSeconds / deltaB)
    for (let i = 0; i < stepsB; i++) {
      simB = tickRace(simB, deltaB)
      simB = updatePlayerProgress(simB, ((i + 1) / stepsB) * 0.4, 60, (i + 1) * deltaB)
    }

    // Both should reach the exact same logical elapsed time
    expect(simA.snapshot.elapsedSeconds).toBe(2.0)
    expect(simB.snapshot.elapsedSeconds).toBe(2.0)

    // Player logical progress should be identical (not affected by frame rate)
    const playerA = simA.snapshot.participants.find((p) => p.isPlayer)
    const playerB = simB.snapshot.participants.find((p) => p.isPlayer)
    expect(playerA?.progress).toBeCloseTo(playerB?.progress ?? 0, 2)
  })
})
