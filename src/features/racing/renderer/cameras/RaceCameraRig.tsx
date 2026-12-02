import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { CameraMode } from '../config/graphicsConfig'

interface RaceCameraRigProps {
  readonly mode: CameraMode
  readonly playerX: number
  readonly playerZ: number
  readonly isFinished?: boolean
  readonly reducedMotion?: boolean
}

export function RaceCameraRig({
  mode,
  playerX,
  playerZ,
  isFinished = false,
  reducedMotion = false,
}: RaceCameraRigProps) {
  const targetLookAt = useRef(new THREE.Vector3())
  const desiredPos = useRef(new THREE.Vector3())
  const smoothedX = useRef(playerX)
  const smoothedZ = useRef(playerZ)

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05)
    smoothedX.current = reducedMotion
      ? playerX
      : THREE.MathUtils.damp(smoothedX.current, playerX, 10, dt)
    smoothedZ.current = reducedMotion
      ? playerZ
      : THREE.MathUtils.damp(smoothedZ.current, playerZ, 10, dt)

    const sx = smoothedX.current
    const sz = smoothedZ.current

    // ── 1. Calculate Target Camera Positions Based on Selected Mode ─
    switch (mode) {
      case 'chase':
        // Behind the player vehicle, low and aggressive
        desiredPos.current.set(sx, 3.4, sz + 7.0)
        targetLookAt.current.set(sx, 1.2, sz - 12.0)
        break

      case 'overhead':
        // Bird's-eye view, zero roll/pitch, calm and accessible
        desiredPos.current.set(0, 26.0, sz - 2.0)
        targetLookAt.current.set(0, 0, sz - 4.0)
        break

      case 'cinematic':
        if (isFinished) {
          // Low dramatic trackside winner angle
          desiredPos.current.set(sx + 4.5, 1.4, sz - 3.5)
          targetLookAt.current.set(sx, 0.8, sz)
        } else {
          // Dynamic low front-quarter tracking shot
          desiredPos.current.set(sx - 3.8, 1.2, sz - 5.5)
          targetLookAt.current.set(sx, 0.8, sz - 1.0)
        }
        break

      case 'isometric':
      default:
        // Elevated three-quarter perspective prioritizing multi-lane race overview
        desiredPos.current.set(sx - 8.5, 11.5, sz + 13.0)
        targetLookAt.current.set(sx * 0.5, 0.5, sz - 8.0)
        break
    }

    // ── 2. Apply Frame-Rate Independent Smooth Interpolation ────────
    if (reducedMotion) {
      camera.position.copy(desiredPos.current)
      camera.lookAt(targetLookAt.current)
    } else {
      const alpha = 1 - Math.exp(-8 * dt)
      camera.position.lerp(desiredPos.current, alpha)
      camera.lookAt(targetLookAt.current)
    }
  })

  return null
}
