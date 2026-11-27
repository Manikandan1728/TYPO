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

  useFrame(({ camera }) => {
    // ── 1. Calculate Target Camera Positions Based on Selected Mode ─
    switch (mode) {
      case 'chase':
        // Behind the player vehicle, low and aggressive
        desiredPos.current.set(playerX, 3.4, playerZ + 7.0)
        targetLookAt.current.set(playerX, 1.2, playerZ - 12.0)
        break

      case 'overhead':
        // Bird's-eye view, zero roll/pitch, calm and accessible
        desiredPos.current.set(0, 26.0, playerZ - 2.0)
        targetLookAt.current.set(0, 0, playerZ - 4.0)
        break

      case 'cinematic':
        if (isFinished) {
          // Low dramatic trackside winner angle
          desiredPos.current.set(playerX + 4.5, 1.4, playerZ - 3.5)
          targetLookAt.current.set(playerX, 0.8, playerZ)
        } else {
          // Dynamic low front-quarter tracking shot
          desiredPos.current.set(playerX - 3.8, 1.2, playerZ - 5.5)
          targetLookAt.current.set(playerX, 0.8, playerZ - 1.0)
        }
        break

      case 'isometric':
      default:
        // Elevated three-quarter perspective prioritizing multi-lane race overview
        desiredPos.current.set(playerX - 8.5, 11.5, playerZ + 13.0)
        targetLookAt.current.set(playerX * 0.5, 0.5, playerZ - 8.0)
        break
    }

    // ── 2. Apply Smooth Interpolation ───────────────────────────────
    if (reducedMotion) {
      camera.position.copy(desiredPos.current)
      camera.lookAt(targetLookAt.current)
    } else {
      camera.position.lerp(desiredPos.current, 0.12)
      camera.lookAt(targetLookAt.current)
    }
  })

  return null
}
