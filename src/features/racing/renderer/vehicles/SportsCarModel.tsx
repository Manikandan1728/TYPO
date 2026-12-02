import { useEffect, useMemo, useRef } from 'react'
import type * as THREE from 'three'
import { calculateWheelRotation } from '../utils/coordinateMapping'
import { WheelMesh } from './WheelMesh'
import {
  createSculptedChassisGeometry,
  createSculptedCanopyGeometry,
} from './sculptedBodyGeometry'
import {
  useAutomotivePaintMaterial,
  useAutomotiveGlassMaterial,
  useCarbonFiberMaterial,
} from '../../../garage/components/AutomotiveMaterials'

export interface SportsCarModelProps {
  readonly color: string
  readonly carNumber: number
  readonly isPlayer?: boolean
  readonly isBraking?: boolean
  readonly distanceTraveled: number
  readonly pitchAngle?: number
  readonly position?: [number, number, number]
  readonly rotation?: [number, number, number]
}

export function SportsCarModel({
  color,
  carNumber: _carNumber,
  isPlayer = false,
  isBraking = false,
  distanceTraveled,
  pitchAngle = 0,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: SportsCarModelProps) {
  const carGroupRef = useRef<THREE.Group>(null)

  // Compute wheel rotation angle from continuous distance
  const wheelRotation = useMemo(
    () => calculateWheelRotation(distanceTraveled),
    [distanceTraveled]
  )

  const chassisRotation: [number, number, number] = [pitchAngle, 0, 0]

  // High-performance materials
  const bodyMaterial = useAutomotivePaintMaterial({
    color,
    metalness: 0.85,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  })

  const glassMaterial = useAutomotiveGlassMaterial({
    tint: '#08080C',
    opacity: 0.85,
  })

  const carbonMaterial = useCarbonFiberMaterial()

  const chassisGeo = useMemo(() => createSculptedChassisGeometry(1.86, 4.3), [])
  const canopyGeo = useMemo(() => createSculptedCanopyGeometry(1.86, 4.3), [])

  useEffect(() => {
    return () => {
      chassisGeo.dispose()
      canopyGeo.dispose()
    }
  }, [chassisGeo, canopyGeo])

  return (
    <group position={position} rotation={rotation}>
      {/* Contact Shadow on asphalt */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.2, 4.6]} />
        <meshBasicMaterial
          color="#000000"
          transparent
          opacity={0.55}
          depthWrite={false}
        />
      </mesh>

      {/* Main Suspended Chassis Group */}
      <group ref={carGroupRef} position={[0, 0.24, 0]} rotation={chassisRotation}>
        {/* 1. Sculpted GT Monocoque Body (Beveled Aerodynamic Profile) */}
        <mesh castShadow receiveShadow geometry={chassisGeo} material={bodyMaterial} />

        {/* 2. Carbon Aerodynamic Side Skirts */}
        <mesh castShadow position={[-0.93, 0.02, 0]} material={carbonMaterial}>
          <boxGeometry args={[0.08, 0.06, 2.25]} />
        </mesh>
        <mesh castShadow position={[0.93, 0.02, 0]} material={carbonMaterial}>
          <boxGeometry args={[0.08, 0.06, 2.25]} />
        </mesh>

        {/* 3. Carbon Aerodynamic Front Splitter */}
        <mesh castShadow position={[0, -0.02, -2.18]} material={carbonMaterial}>
          <boxGeometry args={[1.92, 0.04, 0.36]} />
        </mesh>

        {/* 4. Sculpted Teardrop Glasshouse Canopy */}
        <mesh castShadow receiveShadow geometry={canopyGeo} material={glassMaterial} />

        {/* 5. Aerodynamic Side Mirrors */}
        <mesh castShadow position={[-0.92, 0.38, -0.55]} rotation={[0, 0.2, 0]} material={carbonMaterial}>
          <boxGeometry args={[0.22, 0.08, 0.14]} />
        </mesh>
        <mesh castShadow position={[0.92, 0.38, -0.55]} rotation={[0, -0.2, 0]} material={carbonMaterial}>
          <boxGeometry args={[0.22, 0.08, 0.14]} />
        </mesh>

        {/* 6. Rear Carbon Aerodynamic Diffuser */}
        <mesh castShadow position={[0, 0.03, 2.1]} material={carbonMaterial}>
          <boxGeometry args={[1.82, 0.12, 0.28]} />
        </mesh>

        {/* Diffuser Aero Fins */}
        {[-0.6, -0.2, 0.2, 0.6].map((x, i) => (
          <mesh key={i} position={[x, -0.04, 2.12]} material={carbonMaterial}>
            <boxGeometry args={[0.02, 0.14, 0.26]} />
          </mesh>
        ))}

        {/* 9. High-Intensity LED Headlights */}
        <mesh position={[-0.62, 0.17, -2.05]}>
          <boxGeometry args={[0.32, 0.04, 0.08]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
        <mesh position={[0.62, 0.17, -2.05]}>
          <boxGeometry args={[0.32, 0.04, 0.08]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>

        {/* Headlight Accent DRL Glow (Lime for player, white for bot) */}
        <mesh position={[-0.62, 0.14, -2.06]}>
          <boxGeometry args={[0.33, 0.015, 0.02]} />
          <meshBasicMaterial color={isPlayer ? '#C6F432' : '#FFFFFF'} />
        </mesh>
        <mesh position={[0.62, 0.14, -2.06]}>
          <boxGeometry args={[0.33, 0.015, 0.02]} />
          <meshBasicMaterial color={isPlayer ? '#C6F432' : '#FFFFFF'} />
        </mesh>

        {/* 10. Continuous LED Taillight Lightbar */}
        <mesh position={[0, 0.22, 2.11]}>
          <boxGeometry args={[1.68, isBraking ? 0.06 : 0.035, 0.03]} />
          <meshBasicMaterial color={isBraking ? '#FF1E1E' : '#E11D48'} />
        </mesh>

        {/* 11. Rear GT Wing */}
        <group position={[0, 0.42, 1.85]}>
          <mesh position={[-0.52, 0.08, 0]} material={carbonMaterial}>
            <boxGeometry args={[0.03, 0.26, 0.14]} />
          </mesh>
          <mesh position={[0.52, 0.08, 0]} material={carbonMaterial}>
            <boxGeometry args={[0.03, 0.26, 0.14]} />
          </mesh>
          <mesh
            castShadow
            position={[0, 0.22, 0.02]}
            rotation={[-0.06, 0, 0]}
            material={carbonMaterial}
          >
            <boxGeometry args={[1.96, 0.04, 0.32]} />
          </mesh>
        </group>

        {/* 12. Exhaust Pipes */}
        <group position={[0, 0.06, 2.11]}>
          {[-0.2, 0.2].map((x, i) => (
            <mesh key={i} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.05, 0.05, 0.12, 16]} />
              <meshStandardMaterial color="#27272A" metalness={0.95} roughness={0.1} />
            </mesh>
          ))}
        </group>
      </group>

      {/* ── 4 Articulated Wheels with Vented Disc Rotors & Calipers ──── */}
      {/* Front Left */}
      <WheelMesh
        position={[-0.82, 0.34, -1.35]}
        rotationAngle={wheelRotation}
        wheelStyleId="wheel-five-spoke"
        wheelColorId="wheel-color-chrome"
      />
      {/* Front Right */}
      <WheelMesh
        position={[0.82, 0.34, -1.35]}
        rotationAngle={wheelRotation}
        isRightSide
        wheelStyleId="wheel-five-spoke"
        wheelColorId="wheel-color-chrome"
      />
      {/* Rear Left */}
      <WheelMesh
        position={[-0.82, 0.34, 1.35]}
        rotationAngle={wheelRotation}
        wheelStyleId="wheel-five-spoke"
        wheelColorId="wheel-color-chrome"
      />
      {/* Rear Right */}
      <WheelMesh
        position={[0.82, 0.34, 1.35]}
        rotationAngle={wheelRotation}
        isRightSide
        wheelStyleId="wheel-five-spoke"
        wheelColorId="wheel-color-chrome"
      />
    </group>
  )
}
