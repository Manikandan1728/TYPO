import { useEffect, useRef } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import type { CameraPreset } from './GarageCanvas'
import { PRESET_VECTORS } from './cameraPresets'

export interface GarageCameraControllerProps {
  readonly cameraPreset: CameraPreset
  readonly controlsRef: React.RefObject<OrbitControlsImpl | null>
  readonly vehicleBoundsRef?: React.RefObject<THREE.Group | null>
}

export function GarageCameraController({
  cameraPreset,
  controlsRef,
}: GarageCameraControllerProps) {
  const { camera } = useThree()
  const targetCamPos = useRef(new THREE.Vector3(...PRESET_VECTORS.isometric.pos))
  const targetLookAt = useRef(new THREE.Vector3(0, PRESET_VECTORS.isometric.targetY, 0))
  const isTransitioningRef = useRef(true)

  useEffect(() => {
    const preset = PRESET_VECTORS[cameraPreset] ?? PRESET_VECTORS.isometric
    targetCamPos.current.set(...preset.pos)
    targetLookAt.current.set(0, preset.targetY, 0)
    isTransitioningRef.current = true
  }, [cameraPreset])

  useEffect(() => {
    const controls = controlsRef.current
    if (!controls) return
    const stopTransition = () => {
      isTransitioningRef.current = false
    }
    controls.addEventListener('start', stopTransition)
    return () => {
      controls.removeEventListener('start', stopTransition)
    }
  }, [controlsRef])

  useFrame((_, delta) => {
    const controls = controlsRef.current
    if (!controls) return

    if (isTransitioningRef.current) {
      const lerpFactor = Math.min(delta * 4.5, 1.0)
      camera.position.lerp(targetCamPos.current, lerpFactor)
      controls.target.lerp(targetLookAt.current, lerpFactor)

      if (
        camera.position.distanceTo(targetCamPos.current) < 0.02 &&
        controls.target.distanceTo(targetLookAt.current) < 0.02
      ) {
        camera.position.copy(targetCamPos.current)
        controls.target.copy(targetLookAt.current)
        isTransitioningRef.current = false
      }
    }

    controls.update()
  })

  return null
}
