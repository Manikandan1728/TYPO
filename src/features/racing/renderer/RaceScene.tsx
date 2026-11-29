import { useMemo } from 'react'
import type { RaceParticipant, RaceStateSnapshot } from '../types/race.types'
import type { CameraMode, GraphicsSettings } from './config/graphicsConfig'
import { mapLaneToX, mapProgressToZ, TRACK_CONSTANTS } from './utils/coordinateMapping'
import { TrackCircuit } from './environment/TrackCircuit'
import { TrackLighting } from './lighting/TrackLighting'
import { RaceCameraRig } from './cameras/RaceCameraRig'
import { SportsCarModel } from './vehicles/SportsCarModel'
import { CustomizedVehicleModel } from '../../garage/components/CustomizedVehicleModel'
import { useGarageStore } from '../../garage/store/useGarageStore'
import { ExhaustFlames } from './effects/ExhaustFlames'
import { SparkParticles } from './effects/SparkParticles'
import { TireSmoke } from './effects/TireSmoke'

interface RaceSceneProps {
  readonly snapshot: RaceStateSnapshot
  readonly cameraMode: CameraMode
  readonly graphicsSettings: GraphicsSettings
  readonly correctStreak?: number
  readonly isTypingError?: boolean
}

export function RaceScene({
  snapshot,
  cameraMode,
  graphicsSettings,
  correctStreak = 0,
  isTypingError = false,
}: RaceSceneProps) {
  const { participants, status } = snapshot
  const equippedLoadout = useGarageStore((s) => s.equippedLoadout)

  // Identify player participant
  const player = useMemo(
    () => participants.find((p: RaceParticipant) => p.isPlayer) ?? participants[0],
    [participants]
  )

  const playerLaneIndex = player?.laneIndex ?? 0
  const playerX = mapLaneToX(playerLaneIndex)
  const playerZ = mapProgressToZ(player?.progress ?? 0)

  const isRacing = status === 'in_progress'
  const isFinished = status === 'finished' || player?.status === 'finished'

  // Streak sparks active when player has a high accuracy streak
  const showSparks = graphicsSettings.particles && isRacing && correctStreak >= 15

  // Exhaust flames active when player is maintaining high WPM
  const showFlames =
    graphicsSettings.particles &&
    isRacing &&
    !isTypingError &&
    (player?.currentWpm ?? 0) > 35

  const flameIntensity = Math.min(1.0, ((player?.currentWpm ?? 0) - 30) / 60)

  return (
    <group>
      {/* ── 1. Dynamic Camera Rig ────────────────────────────────────── */}
      <RaceCameraRig
        mode={cameraMode}
        playerX={playerX}
        playerZ={playerZ}
        isFinished={isFinished}
        reducedMotion={graphicsSettings.reducedMotion}
      />

      {/* ── 2. Track Lighting & Atmosphere ───────────────────────────── */}
      <TrackLighting enableShadows={graphicsSettings.shadows} />

      {/* ── 3. Midnight Grand Prix Circuit Geometry ──────────────────── */}
      <TrackCircuit />

      {/* ── 4. Vehicle Grid Roster ───────────────────────────────────── */}
      {participants.map((p: RaceParticipant) => {
        const laneX = mapLaneToX(p.laneIndex)
        const currentZ = mapProgressToZ(p.progress)
        const distanceMeters = p.progress * TRACK_CONSTANTS.LENGTH
        const isBraking = p.isPlayer ? isTypingError : false

        return (
          <group key={p.id} position={[laneX, 0, currentZ]}>
            {p.isPlayer ? (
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
                pitchAngle={isBraking ? 0.03 : p.status === 'racing' ? -0.015 : 0}
              />
            ) : (
              <SportsCarModel
                color={p.carColor}
                carNumber={p.carNumber}
                isPlayer={false}
                isBraking={isBraking}
                distanceTraveled={distanceMeters}
                pitchAngle={p.status === 'racing' ? -0.015 : 0}
              />
            )}

            {/* Cosmetic Effects for Player Vehicle */}
            {p.isPlayer && (
              <>
                <ExhaustFlames active={showFlames} intensity={flameIntensity} />
                <SparkParticles active={showSparks} />
                <TireSmoke active={isBraking || (isRacing && p.progress < 0.05)} />
              </>
            )}
          </group>
        )
      })}
    </group>
  )
}
