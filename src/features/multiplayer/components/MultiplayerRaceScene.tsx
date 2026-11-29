import { useMemo } from 'react'
import type { CameraMode, GraphicsSettings } from '../../racing/renderer/config/graphicsConfig'
import { mapLaneToX, mapProgressToZ, TRACK_CONSTANTS } from '../../racing/renderer/utils/coordinateMapping'
import { TrackCircuit } from '../../racing/renderer/environment/TrackCircuit'
import { TrackLighting } from '../../racing/renderer/lighting/TrackLighting'
import { RaceCameraRig } from '../../racing/renderer/cameras/RaceCameraRig'
import { SportsCarModel } from '../../racing/renderer/vehicles/SportsCarModel'
import { CustomizedVehicleModel } from '../../garage/components/CustomizedVehicleModel'
import { useGarageStore } from '../../garage/store/useGarageStore'
import { ExhaustFlames } from '../../racing/renderer/effects/ExhaustFlames'
import { SparkParticles } from '../../racing/renderer/effects/SparkParticles'
import { TireSmoke } from '../../racing/renderer/effects/TireSmoke'
import type { InterpolatedRaceFrame } from '../services/snapshotInterpolationBuffer'

const MULTIPLAYER_LIVERY_COLORS: Record<string, string> = {
  'apex-gt': '#84cc16',       // Electric Lime
  'phantom-r': '#06b6d4',     // Cyan
  'vortex-turbo': '#f59e0b',  // Amber Boost
  'spectre-s': '#ec4899',     // Magenta Track
  'cyber-sport': '#8b5cf6',   // Cyber Purple
  'midnight-racer': '#10b981',// Emerald Green
}

interface MultiplayerRaceSceneProps {
  readonly currentFrame: InterpolatedRaceFrame | null
  readonly localPlayerId: string
  readonly cameraMode: CameraMode
  readonly graphicsSettings: GraphicsSettings
  readonly isStrictBlocked: boolean
  readonly raceState: string
  readonly correctStreak?: number
}

export function MultiplayerRaceScene({
  currentFrame,
  localPlayerId,
  cameraMode,
  graphicsSettings,
  isStrictBlocked,
  raceState,
  correctStreak = 0,
}: MultiplayerRaceSceneProps) {
  const participants = useMemo(() => currentFrame?.participants ?? [], [currentFrame])
  const equippedLoadout = useGarageStore((s) => s.equippedLoadout)

  // Identify local participant
  const localPlayer = useMemo(
    () => participants.find((p) => p.id === localPlayerId) ?? participants[0],
    [participants, localPlayerId]
  )

  const localLaneIndex = localPlayer?.laneIndex ?? 0
  const localX = mapLaneToX(localLaneIndex)
  const localZ = mapProgressToZ(localPlayer?.visualProgress ?? 0)

  const isRacing = raceState === 'racing'
  const isFinished = raceState === 'completed' || (localPlayer?.isFinished ?? false)

  // Cosmetic visual effects triggers for local player
  const showSparks = graphicsSettings.particles && isRacing && correctStreak >= 15
  const showFlames =
    graphicsSettings.particles &&
    isRacing &&
    !isStrictBlocked &&
    (localPlayer?.currentWpm ?? 0) > 35
  const flameIntensity = Math.min(1.0, ((localPlayer?.currentWpm ?? 0) - 30) / 60)

  return (
    <group>
      {/* ── 1. Dynamic Camera Rig ────────────────────────────────────── */}
      <RaceCameraRig
        mode={cameraMode}
        playerX={localX}
        playerZ={localZ}
        isFinished={isFinished}
        reducedMotion={graphicsSettings.reducedMotion}
      />

      {/* ── 2. Track Lighting & Atmosphere ───────────────────────────── */}
      <TrackLighting enableShadows={graphicsSettings.shadows} />

      {/* ── 3. Circuit Geometry (Midnight Grand Prix 5-Lane Sprint) ─── */}
      <TrackCircuit />

      {/* ── 4. Multiplayer Vehicle Roster (2–6 Actual Competitors) ───── */}
      {participants.map((p) => {
        const isLocal = p.id === localPlayerId
        const laneX = mapLaneToX(p.laneIndex)
        const currentZ = mapProgressToZ(p.visualProgress)
        const distanceMeters = p.visualProgress * TRACK_CONSTANTS.LENGTH
        const carColor = MULTIPLAYER_LIVERY_COLORS[p.vehicleId] || '#84cc16'
        const isBraking = isLocal ? isStrictBlocked : p.isStrictBlocked

        return (
          <group key={p.id} position={[laneX, 0, currentZ]}>
            {isLocal ? (
              <CustomizedVehicleModel
                vehicleId={equippedLoadout.equippedVehicle}
                bodyPaintId={equippedLoadout.bodyPaintId}
                wheelStyleId={equippedLoadout.wheelStyleId}
                wheelColorId={equippedLoadout.wheelColorId}
                liveryId={equippedLoadout.liveryId}
                underglow={equippedLoadout.underglow}
                exhaustEffectId={equippedLoadout.exhaustEffectId}
                isPlayer={true}
                isBraking={isBraking}
                distanceTraveled={distanceMeters}
                pitchAngle={isBraking ? 0.03 : isRacing ? -0.015 : 0}
              />
            ) : (
              <SportsCarModel
                color={carColor}
                carNumber={p.laneIndex + 1}
                isPlayer={false}
                isBraking={isBraking}
                distanceTraveled={distanceMeters}
                pitchAngle={isBraking ? 0.03 : isRacing ? -0.015 : 0}
              />
            )}

            {/* In-World Nameplate */}
            <mesh position={[0, 1.8, 0]}>
              <planeGeometry args={[2.0, 0.45]} />
              <meshBasicMaterial
                color={isLocal ? '#84cc16' : '#18181b'}
                transparent
                opacity={0.85}
              />
            </mesh>

            {/* Cosmetic Effects for Local Driver */}
            {isLocal && (
              <>
                <ExhaustFlames active={showFlames} intensity={flameIntensity} />
                <SparkParticles active={showSparks} />
                <TireSmoke active={isBraking || (isRacing && p.visualProgress < 0.05)} />
              </>
            )}
          </group>
        )
      })}
    </group>
  )
}
