import { useEffect, useRef, useState } from 'react'
import type { RaceParticipant, RaceStateSnapshot } from '../types/race.types'
import {
  type CameraMode,
  type GraphicsPreset,
  type GraphicsSettings,
  loadAudioSettings,
  loadGraphicsSettings,
  PRESET_CONFIGS,
  saveAudioSettings,
  saveGraphicsSettings,
} from './config/graphicsConfig'
import { isWebGLAvailable } from './utils/webglDetection'
import { RaceCanvas } from './RaceCanvas'
import { RaceRendererFallback } from './RaceRendererFallback'
import { RaceAudioManager } from './audio/RaceAudioManager'

interface RaceRenderer3DProps {
  readonly snapshot: RaceStateSnapshot
  readonly correctStreak?: number
  readonly isTypingError?: boolean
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

export function RaceRenderer3D({
  snapshot,
  correctStreak = 0,
  isTypingError = false,
  onFocusRequested,
}: RaceRenderer3DProps) {
  // Check WebGL availability
  const [webglSupported] = useState(() => isWebGLAvailable())
  const [use2DFallback, setUse2DFallback] = useState(false)

  // Settings State
  const [graphicsSettings, setGraphicsSettings] = useState<GraphicsSettings>(() =>
    loadGraphicsSettings()
  )
  const [cameraMode, setCameraMode] = useState<CameraMode>('isometric')
  const [audioSettings, setAudioSettings] = useState(() => loadAudioSettings())
  const [showSettingsDropdown, setShowSettingsDropdown] = useState(false)

  // Audio Manager Ref
  const audioManagerRef = useRef<RaceAudioManager | null>(null)
  const lastCountdownRef = useRef<number | null>(null)
  const wasFinishedRef = useRef(false)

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

  // Handle countdown sound triggers
  useEffect(() => {
    if (snapshot.status === 'countdown' && snapshot.countdownValue !== lastCountdownRef.current) {
      lastCountdownRef.current = snapshot.countdownValue
      audioManagerRef.current?.playCountdownBeep(snapshot.countdownValue === 0)
    }

    if (snapshot.status === 'in_progress') {
      audioManagerRef.current?.startEngine()
      const player = snapshot.participants.find((p: RaceParticipant) => p.isPlayer)
      const speedRatio = player ? Math.min(1.0, player.currentWpm / 120) : 0
      audioManagerRef.current?.setEngineThrottle(speedRatio)
    } else if (snapshot.status === 'finished') {
      audioManagerRef.current?.setEngineThrottle(0.1)
      if (!wasFinishedRef.current) {
        wasFinishedRef.current = true
        audioManagerRef.current?.playVictoryFanfare()
      }
    }
  }, [snapshot.countdownValue, snapshot.participants, snapshot.status])

  // Typing mistake audio cue
  useEffect(() => {
    if (isTypingError) {
      audioManagerRef.current?.playTypingMistake()
    }
  }, [isTypingError])

  // Switch graphics preset
  const handleSelectPreset = (preset: GraphicsPreset) => {
    if (preset === 'auto') return
    const updated = PRESET_CONFIGS[preset]
    setGraphicsSettings(updated)
  }

  // Fallback to 2D if WebGL is unavailable or user explicitly chose 2D
  if (!webglSupported || use2DFallback) {
    return (
      <RaceRendererFallback
        snapshot={snapshot}
        reason={
          !webglSupported
            ? 'Hardware-accelerated WebGL is not available on this device.'
            : '2D Mode selected.'
        }
        onRetry3D={webglSupported ? () => setUse2DFallback(false) : undefined}
      />
    )
  }

  const { participants, status, countdownValue } = snapshot

  return (
    <div className="relative flex w-full flex-col gap-3 rounded-2xl border border-subtle bg-surface p-4 shadow-2xl backdrop-blur-md">
      {/* ── 3D Viewport Controls Header ─────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle pb-3">
        <div className="flex items-center gap-3">
          <span className="flex h-2.5 w-2.5 rounded-full bg-lime animate-pulse" />
          <span className="font-display text-xs font-bold uppercase tracking-wider text-white">
            Midnight Grand Prix &bull; 3D
          </span>
          <span className="rounded-full bg-white/5 px-2 py-0.5 font-mono text-[10px] text-muted">
            WebGL
          </span>
        </div>

        {/* Viewport Control Actions */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Camera Mode Selector */}
          <div className="flex items-center gap-1 rounded-lg border border-subtle bg-midnight/80 p-0.5">
            {CAMERA_MODES.map((cm) => (
              <button
                key={cm.id}
                type="button"
                onClick={() => setCameraMode(cm.id)}
                className={`rounded px-2 py-0.5 font-display text-[11px] font-semibold transition-colors ${
                  cameraMode === cm.id
                    ? 'bg-lime text-midnight font-bold'
                    : 'text-muted hover:text-white'
                }`}
              >
                {cm.label}
              </button>
            ))}
          </div>

          {/* Audio Mute / Unmute Toggle */}
          <button
            type="button"
            title={audioSettings.muted ? 'Unmute Race Audio' : 'Mute Race Audio'}
            onClick={() => {
              setAudioSettings((prev) => ({ ...prev, muted: !prev.muted }))
            }}
            className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition-colors ${
              audioSettings.muted
                ? 'border-subtle bg-surfaceElevated text-muted'
                : 'border-lime/40 bg-lime/10 text-lime font-bold'
            }`}
          >
            {audioSettings.muted ? '🔇 Muted' : '🔊 Audio'}
          </button>

          {/* Graphics Settings Toggle */}
          <button
            type="button"
            onClick={() => setShowSettingsDropdown((prev) => !prev)}
            className="rounded-lg border border-subtle bg-surfaceElevated px-2.5 py-1 font-display text-xs font-semibold text-muted hover:text-white transition-colors"
          >
            ⚙️ {graphicsSettings.preset.toUpperCase()}
          </button>

          {/* Toggle 2D Mode */}
          <button
            type="button"
            onClick={() => setUse2DFallback(true)}
            className="rounded-lg border border-subtle bg-surfaceElevated px-2 py-1 font-mono text-[11px] text-muted hover:text-white transition-colors"
            title="Switch to lightweight 2D SVG track visualizer"
          >
            2D
          </button>
        </div>
      </div>

      {/* ── Dropdown Graphics Settings Bar ──────────────────────────── */}
      {showSettingsDropdown && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-subtle bg-surfaceElevated p-3 text-xs animate-in fade-in duration-150">
          <div className="flex items-center gap-2">
            <span className="font-display font-semibold text-muted">Graphics Quality:</span>
            <div className="flex items-center gap-1">
              {GRAPHICS_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  className={`rounded px-2 py-0.5 font-mono text-[11px] transition-colors ${
                    graphicsSettings.preset === p.id
                      ? 'bg-lime text-midnight font-bold'
                      : 'text-muted hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-1.5 cursor-pointer text-muted hover:text-white">
              <input
                type="checkbox"
                checked={graphicsSettings.reducedMotion}
                onChange={(e) =>
                  setGraphicsSettings((prev) => ({
                    ...prev,
                    reducedMotion: e.target.checked,
                  }))
                }
                className="rounded border-subtle bg-midnight text-lime focus:ring-0"
              />
              <span>Reduced Motion</span>
            </label>
            <button
              type="button"
              onClick={() => setShowSettingsDropdown(false)}
              className="text-[11px] text-muted hover:text-white"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* ── 3D Canvas Viewport ───────────────────────────────────────── */}
      <div className="relative">
        <RaceCanvas
          snapshot={snapshot}
          cameraMode={cameraMode}
          graphicsSettings={graphicsSettings}
          correctStreak={correctStreak}
          isTypingError={isTypingError}
          onCanvasClick={onFocusRequested}
        />

        {/* Live Standings Floating HUD Overlay */}
        <div className="absolute top-3 right-3 flex flex-col gap-1 z-20 pointer-events-none">
          {participants
            .slice()
            .sort((a: RaceParticipant, b: RaceParticipant) => (a.rank ?? 99) - (b.rank ?? 99))
            .map((p: RaceParticipant) => {
              const isFinished = p.status === 'finished'
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-2 rounded-md px-2 py-1 font-mono text-[11px] backdrop-blur-md shadow-md ${
                    p.isPlayer
                      ? 'border border-lime/60 bg-midnight/80 text-lime font-bold'
                      : 'border border-subtle/40 bg-midnight/60 text-white/80'
                  }`}
                >
                  <span className="font-display font-bold">#{p.rank ?? '-'}</span>
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: p.carColor }}
                  />
                  <span className="truncate max-w-[70px]">{p.name}</span>
                  <span className="text-[10px] text-muted">
                    {isFinished ? 'FIN' : `${p.currentWpm} WPM`}
                  </span>
                </div>
              )
            })}
        </div>

        {/* Countdown Overlay */}
        {status === 'countdown' && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-midnight/70 backdrop-blur-sm pointer-events-none">
            <span className="font-display text-7xl font-black text-lime animate-bounce tracking-tighter drop-shadow-[0_0_32px_rgba(198,244,50,0.6)]">
              {countdownValue > 0 ? countdownValue : 'GO!'}
            </span>
            <span className="mt-2 font-display text-xs font-bold uppercase tracking-widest text-white/80">
              Midnight Grand Prix
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
