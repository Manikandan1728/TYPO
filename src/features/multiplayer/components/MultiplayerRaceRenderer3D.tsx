import { useEffect, useRef, useState, useMemo } from 'react'
import type { RaceSnapshot } from '../types/race.types'
import {
  type CameraMode,
  type GraphicsPreset,
  type GraphicsSettings,
  loadAudioSettings,
  loadGraphicsSettings,
  PRESET_CONFIGS,
  saveAudioSettings,
  saveGraphicsSettings,
} from '../../racing/renderer/config/graphicsConfig'
import { isWebGLAvailable } from '../../racing/renderer/utils/webglDetection'
import { MultiplayerRaceCanvas } from './MultiplayerRaceCanvas'
import { RaceAudioManager } from '../../racing/renderer/audio/RaceAudioManager'
import { MultiplayerRaceScene } from './MultiplayerRaceScene'
import { MultiplayerRaceTrack } from './MultiplayerRaceTrack'
import {
  SnapshotInterpolationBuffer,
  type InterpolatedRaceFrame,
} from '../services/snapshotInterpolationBuffer'

interface MultiplayerRaceRenderer3DProps {
  readonly snapshot: RaceSnapshot
  readonly localPlayerId: string
  readonly isStrictBlocked: boolean
  readonly correctStreak?: number
  readonly onFocusRequested?: () => void
}

const CAMERA_MODES: { id: CameraMode; label: string }[] = [
  { id: 'isometric', label: 'Isometric' },
  { id: 'chase', label: 'Chase' },
  { id: 'overhead', label: 'Overhead' },
  { id: 'cinematic', label: 'Cinematic' },
]

const GRAPHICS_PRESETS: { id: GraphicsPreset; label: string }[] = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'ultra', label: 'Ultra' },
]

export function MultiplayerRaceRenderer3D({
  snapshot,
  localPlayerId,
  isStrictBlocked,
  correctStreak = 0,
  onFocusRequested,
}: MultiplayerRaceRenderer3DProps) {
  // Check WebGL availability
  const [webglSupported] = useState(() => isWebGLAvailable())
  const [use2DFallback, setUse2DFallback] = useState(false)

  // Settings State
  const [graphicsSettings, setGraphicsSettings] = useState<GraphicsSettings>(() =>
    loadGraphicsSettings()
  )
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase')
  const [audioSettings, setAudioSettings] = useState(() => loadAudioSettings())
  const [showSettingsDropdown, setShowSettingsDropdown] = useState(false)

  // Audio Manager Ref
  const audioManagerRef = useRef<RaceAudioManager | null>(null)
  const wasFinishedRef = useRef(false)

  // Snapshot Interpolation Buffer Ref
  const bufferRef = useRef<SnapshotInterpolationBuffer>(new SnapshotInterpolationBuffer(100, 25))
  const [currentFrame, setCurrentFrame] = useState<InterpolatedRaceFrame | null>(null)

  // Push incoming authoritative snapshots to interpolation buffer
  useEffect(() => {
    bufferRef.current.pushSnapshot(snapshot)
  }, [snapshot])

  // Continuous animation frame loop to smoothly interpolate visual vehicle positions
  useEffect(() => {
    let animId: number
    const targetDelay = bufferRef.current.getInterpolationDelay()

    const updateLoop = () => {
      // Calculate target render time based on server timestamp minus interpolation buffer window
      const now = Date.now()
      const targetRenderTime = now - targetDelay
      const frame = bufferRef.current.interpolate(targetRenderTime, localPlayerId)
      if (frame) {
        setCurrentFrame(frame)
      }
      animId = requestAnimationFrame(updateLoop)
    }

    animId = requestAnimationFrame(updateLoop)
    return () => cancelAnimationFrame(animId)
  }, [localPlayerId])

  // Initialize and tear down audio manager
  useEffect(() => {
    const initialSettings = loadAudioSettings()
    const manager = new RaceAudioManager(initialSettings)
    audioManagerRef.current = manager

    return () => {
      manager.dispose()
      audioManagerRef.current = null
    }
  }, [])

  // Sync audio settings
  useEffect(() => {
    audioManagerRef.current?.updateSettings(audioSettings)
    saveAudioSettings(audioSettings)
  }, [audioSettings])

  // Sync graphics settings
  useEffect(() => {
    saveGraphicsSettings(graphicsSettings)
  }, [graphicsSettings])

  // Handle engine sound, countdown, and finish fanfare
  useEffect(() => {
    if (snapshot.state === 'racing') {
      audioManagerRef.current?.startEngine()
      const local = snapshot.players.find((p) => p.id === localPlayerId)
      const speedRatio = local ? Math.min(1.0, local.correctWpm / 120) : 0
      audioManagerRef.current?.setEngineThrottle(speedRatio)
    } else if (snapshot.state === 'completed') {
      audioManagerRef.current?.setEngineThrottle(0.1)
      if (!wasFinishedRef.current) {
        wasFinishedRef.current = true
        audioManagerRef.current?.playVictoryFanfare()
      }
    }
  }, [snapshot.state, snapshot.players, localPlayerId])

  // Typing mistake audio cue
  useEffect(() => {
    if (isStrictBlocked) {
      audioManagerRef.current?.playTypingMistake()
    }
  }, [isStrictBlocked])

  // Switch graphics preset
  const handleSelectPreset = (preset: GraphicsPreset) => {
    if (preset === 'auto') return
    const updated = PRESET_CONFIGS[preset]
    setGraphicsSettings(updated)
  }

  // Local player state
  const myPlayer = useMemo(
    () => snapshot.players.find((p) => p.id === localPlayerId),
    [snapshot.players, localPlayerId]
  )

  // If WebGL is unavailable or user explicitly chose 2D
  if (!webglSupported || use2DFallback) {
    return (
      <div className="space-y-3" data-testid="multiplayer-2d-fallback-view">
        <div className="flex items-center justify-between px-2">
          <div className="text-xs font-mono text-muted flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            2D Sprint Circuit
            {!webglSupported && <span className="text-amber-400 font-bold">(WebGL Unavailable)</span>}
          </div>
          {webglSupported && (
            <button
              type="button"
              data-testid="switch-to-3d-btn"
              onClick={() => setUse2DFallback(false)}
              className="text-xs font-mono text-lime hover:underline"
            >
              Switch to 3D Experience →
            </button>
          )}
        </div>
        <MultiplayerRaceTrack players={snapshot.players} currentUserId={localPlayerId} />
      </div>
    )
  }

  return (
    <div
      data-testid="multiplayer-race-renderer-3d"
      className="relative w-full rounded-2xl overflow-hidden border border-subtle bg-midnight shadow-2xl select-none"
      style={{ height: '380px' }}
      onClick={() => onFocusRequested?.()}
    >
      {/* ── 1. Three.js / R3F Canvas ──────────────────────────────────────── */}
      <MultiplayerRaceCanvas graphicsSettings={graphicsSettings}>
        <MultiplayerRaceScene
          currentFrame={currentFrame}
          localPlayerId={localPlayerId}
          cameraMode={cameraMode}
          graphicsSettings={graphicsSettings}
          isStrictBlocked={isStrictBlocked}
          raceState={snapshot.state}
          correctStreak={correctStreak}
        />
      </MultiplayerRaceCanvas>

      {/* ── 2. Top-Left: Camera Perspectives HUD ───────────────────────────── */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 p-1 rounded-xl bg-midnight/80 backdrop-blur border border-subtle shadow-lg">
        {CAMERA_MODES.map((mode) => (
          <button
            key={mode.id}
            type="button"
            data-testid={`camera-btn-${mode.id}`}
            onClick={(e) => {
              e.stopPropagation()
              setCameraMode(mode.id)
            }}
            className={`px-2.5 py-1 text-xs font-mono rounded-lg transition-all ${
              cameraMode === mode.id
                ? 'bg-lime text-midnight font-bold shadow-sm'
                : 'text-muted hover:text-white hover:bg-surface-elevated'
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>

      {/* ── 3. Top-Right: Settings, 2D Toggle, Audio Controls ───────────────── */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
        {/* Switch to 2D Fallback */}
        <button
          type="button"
          data-testid="switch-to-2d-btn"
          onClick={(e) => {
            e.stopPropagation()
            setUse2DFallback(true)
          }}
          className="px-2.5 py-1 text-xs font-mono rounded-xl bg-midnight/80 backdrop-blur border border-subtle text-muted hover:text-white hover:border-lime/40 transition-all shadow-lg"
          title="Switch to lightweight 2D track"
        >
          2D Mode
        </button>

        {/* Audio Mute Toggle */}
        <button
          type="button"
          data-testid="audio-toggle-btn"
          onClick={(e) => {
            e.stopPropagation()
            setAudioSettings((prev) => ({ ...prev, muted: !prev.muted }))
          }}
          className={`p-1.5 rounded-xl border backdrop-blur transition-all shadow-lg text-xs font-mono ${
            audioSettings.muted
              ? 'bg-midnight/80 border-subtle text-muted hover:text-white'
              : 'bg-lime/20 border-lime/40 text-lime'
          }`}
          title={audioSettings.muted ? 'Unmute race audio' : 'Mute race audio'}
        >
          {audioSettings.muted ? '🔇' : '🔊'}
        </button>

        {/* Graphics Settings Trigger */}
        <div className="relative">
          <button
            type="button"
            data-testid="graphics-settings-btn"
            onClick={(e) => {
              e.stopPropagation()
              setShowSettingsDropdown((prev) => !prev)
            }}
            className="p-1.5 rounded-xl bg-midnight/80 backdrop-blur border border-subtle text-muted hover:text-white hover:border-lime/40 transition-all shadow-lg text-xs font-mono"
            title="Graphics presets"
          >
            ⚙️
          </button>

          {/* Settings Dropdown Popover */}
          {showSettingsDropdown && (
            <div
              data-testid="graphics-dropdown"
              className="absolute right-0 mt-2 w-48 p-3 rounded-xl bg-surface border border-subtle shadow-2xl z-20 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <div className="text-[10px] font-mono uppercase text-muted mb-1.5">
                  Visual Fidelity
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {GRAPHICS_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      data-testid={`preset-btn-${p.id}`}
                      onClick={() => handleSelectPreset(p.id)}
                      className={`px-2 py-1 text-xs font-mono rounded-lg border text-center transition-all ${
                        graphicsSettings.preset === p.id
                          ? 'border-lime bg-lime/10 text-lime font-bold'
                          : 'border-subtle bg-midnight text-muted hover:text-white'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── 4. Bottom HUD: Real-Time Position, WPM, and Error Indicators ─────── */}
      <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-xl bg-midnight/85 backdrop-blur border border-subtle flex items-center gap-2 shadow-lg">
            <span className="text-[10px] font-mono text-muted uppercase">Grid Pos</span>
            <span className="text-base font-display font-black text-lime">
              #{myPlayer?.currentRank ?? 1}
            </span>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-midnight/85 backdrop-blur border border-subtle flex items-center gap-2 shadow-lg">
            <span className="text-[10px] font-mono text-muted uppercase">Speed</span>
            <span className="text-base font-display font-black text-white">
              {myPlayer?.correctWpm ?? 0}
              <span className="text-xs font-mono text-muted font-normal ml-1">WPM</span>
            </span>
          </div>
        </div>

        {isStrictBlocked && (
          <div
            data-testid="hud-braking-indicator"
            className="px-3 py-1.5 rounded-xl bg-red-500/20 border border-red-500/50 text-red-400 font-mono text-xs font-bold animate-pulse shadow-lg"
          >
            ⚠️ STRICT BRAKE ENGAGED
          </div>
        )}
      </div>
    </div>
  )
}
