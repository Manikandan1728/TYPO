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

  useEffect(() => {
    const preset = PRESET_VECTORS[cameraPreset] ?? PRESET_VECTORS.isometric
    targetCamPos.current.set(...preset.pos)
    targetLookAt.current.set(0, preset.targetY, 0)
  }, [cameraPreset])

  useFrame((_, delta) => {
    const controls = controlsRef.current
    if (!controls) return

    // Smooth lerp camera position towards active preset
    const lerpFactor = Math.min(delta * 4.5, 1.0)
    camera.position.lerp(targetCamPos.current, lerpFactor)

    // Smooth lerp controls target
    controls.target.lerp(targetLookAt.current, lerpFactor)
    controls.update()
  })

  return null
}
