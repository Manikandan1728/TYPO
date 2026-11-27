import type { AudioSettings } from '../config/graphicsConfig'

/**
 * High-performance Web Audio engine sound synthesizer for Wordpace.
 * Pure procedural synthesis with zero external audio assets, zero copyright risk,
 * zero network latency, and realistic reactive feedback.
 */
export class RaceAudioManager {
  private ctx: AudioContext | null = null
  private engineGain: GainNode | null = null
  private effectsGain: GainNode | null = null
  private masterGain: GainNode | null = null
  private engineOsc: OscillatorNode | null = null
  private engineSubOsc: OscillatorNode | null = null
  private settings: AudioSettings
  private isEngineRunning = false

  constructor(initialSettings: AudioSettings) {
    this.settings = initialSettings
  }

  /**
   * Initializes the AudioContext after user interaction (fulfills browser autoplay restrictions).
   */
  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {})
      }
      return this.ctx
    }

    try {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext

      if (!AudioCtxClass) return null

      this.ctx = new AudioCtxClass()

      // Master bus
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = this.settings.muted ? 0 : this.settings.masterVolume
      this.masterGain.connect(this.ctx.destination)

      // Engine sub-bus
      this.engineGain = this.ctx.createGain()
      this.engineGain.gain.value = this.settings.engineVolume
      this.engineGain.connect(this.masterGain)

      // Effects sub-bus
      this.effectsGain = this.ctx.createGain()
      this.effectsGain.gain.value = this.settings.effectsVolume
      this.effectsGain.connect(this.masterGain)

      return this.ctx
    } catch {
      return null
    }
  }

  /**
   * Starts the continuous procedural combustion engine drone.
   */
  startEngine(): void {
    if (this.isEngineRunning) return
    const ctx = this.ensureContext()
    if (!ctx || !this.engineGain) return

    try {
      // Main combustion oscillator (sawtooth for aggressive harmonic grit)
      this.engineOsc = ctx.createOscillator()
      this.engineOsc.type = 'sawtooth'
      this.engineOsc.frequency.setValueAtTime(55, ctx.currentTime) // Idle at 55 Hz (A1)

      // Lowpass filter to muffle harsh high frequencies
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(350, ctx.currentTime)

      // Sub-harmonic bass oscillator (sine wave for mechanical body vibration)
      this.engineSubOsc = ctx.createOscillator()
      this.engineSubOsc.type = 'sine'
      this.engineSubOsc.frequency.setValueAtTime(27.5, ctx.currentTime)

      const subGain = ctx.createGain()
      subGain.gain.value = 0.6

      this.engineOsc.connect(filter)
      filter.connect(this.engineGain)

      this.engineSubOsc.connect(subGain)
      subGain.connect(this.engineGain)

      this.engineOsc.start()
      this.engineSubOsc.start()
      this.isEngineRunning = true
    } catch {
      // Audio fallback
    }
  }

  /**
   * Sets engine RPM / throttle pitch dynamically based on normalized vehicle velocity.
   * @param speedRatio Normalized speed 0.0 (idle) to 1.0 (top speed)
   */
  setEngineThrottle(speedRatio: number): void {
    if (!this.ctx || !this.engineOsc || !this.engineSubOsc) return

    const clampedRatio = Math.max(0, Math.min(1.0, speedRatio))
    const now = this.ctx.currentTime

    // Shift fundamental frequency smoothly from 55Hz (idle) to 220Hz (high speed)
    const targetFreq = 55 + clampedRatio * 165
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08)
    this.engineSubOsc.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.08)
  }

  /**
   * Stops the engine sound.
   */
  stopEngine(): void {
    if (!this.isEngineRunning) return
    try {
      this.engineOsc?.stop()
      this.engineSubOsc?.stop()
      this.engineOsc?.disconnect()
      this.engineSubOsc?.disconnect()
    } catch {
      // Ignore
    }
    this.engineOsc = null
    this.engineSubOsc = null
    this.isEngineRunning = false
  }

  /**
   * Play starting grid countdown chime.
   */
  playCountdownBeep(isGo: boolean): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.effectsGain) return

    try {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sine'
      const freq = isGo ? 1400 : 700
      const duration = isGo ? 0.45 : 0.2

      osc.frequency.setValueAtTime(freq, ctx.currentTime)

      gain.gain.setValueAtTime(0.4, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)

      osc.connect(gain)
      gain.connect(this.effectsGain)

      osc.start()
      osc.stop(ctx.currentTime + duration)
    } catch {
      // Ignore
    }
  }

  /**
   * Play high-RPM exhaust backfire pop.
   */
  playExhaustPop(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.effectsGain) return

    try {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(140, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.1)

      gain.gain.setValueAtTime(0.5, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)

      osc.connect(gain)
      gain.connect(this.effectsGain)

      osc.start()
      osc.stop(ctx.currentTime + 0.1)
    } catch {
      // Ignore
    }
  }

  /**
   * Play subtle audio cue when a typing mistake occurs.
   */
  playTypingMistake(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.effectsGain) return

    try {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(220, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.08)

      gain.gain.setValueAtTime(0.2, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08)

      osc.connect(gain)
      gain.connect(this.effectsGain)

      osc.start()
      osc.stop(ctx.currentTime + 0.08)
    } catch {
      // Ignore
    }
  }

  /**
   * Play victory celebration sound when crossing finish line.
   */
  playVictoryFanfare(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.effectsGain) return

    const notes = [523.25, 659.25, 783.99, 1046.5] // C5, E5, G5, C6 (Major triad)
    notes.forEach((freq, idx) => {
      try {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        const startTime = ctx.currentTime + idx * 0.12
        const duration = 0.35

        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, startTime)

        gain.gain.setValueAtTime(0.3, startTime)
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration)

        osc.connect(gain)
        gain.connect(this.effectsGain!)

        osc.start(startTime)
        osc.stop(startTime + duration)
      } catch {
        // Ignore
      }
    })
  }

  /**
   * Updates audio levels and mute state.
   */
  updateSettings(newSettings: AudioSettings): void {
    this.settings = newSettings
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(
        newSettings.muted ? 0 : newSettings.masterVolume,
        this.ctx.currentTime
      )
    }
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setValueAtTime(
        newSettings.engineVolume,
        this.ctx.currentTime
      )
    }
    if (this.effectsGain && this.ctx) {
      this.effectsGain.gain.setValueAtTime(
        newSettings.effectsVolume,
        this.ctx.currentTime
      )
    }
  }

  /**
   * Complete teardown and release of all Web Audio resources.
   */
  dispose(): void {
    this.stopEngine()
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {})
    }
    this.ctx = null
    this.masterGain = null
    this.engineGain = null
    this.effectsGain = null
  }
}
