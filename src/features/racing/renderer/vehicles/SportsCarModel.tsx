import { useMemo, useRef } from 'react'
import type * as THREE from 'three'
import { calculateWheelRotation } from '../utils/coordinateMapping'
import { WheelMesh } from './WheelMesh'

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

  // Subtle chassis vibration / pitch
  const chassisRotation: [number, number, number] = [pitchAngle, 0, 0]

  return (
    <group position={position} rotation={rotation}>
      {/* Contact Shadow on asphalt directly beneath vehicle */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.2, 4.6]} />
        <meshBasicMaterial
          color="#000000"
          transparent
          opacity={0.55}
          depthWrite={false}
        />
      </mesh>

      {/* Main Suspended Chassis Group (Affected by pitch / acceleration) */}
      <group ref={carGroupRef} position={[0, 0.38, 0]} rotation={chassisRotation}>
        {/* ── 1. Lower Aerodynamic Body / Tub ────────────────────────── */}
        <mesh castShadow receiveShadow position={[0, 0.18, 0]}>
          <boxGeometry args={[1.86, 0.36, 4.3]} />
          <meshStandardMaterial
            color={color}
            metalness={0.85}
            roughness={0.2}
            envMapIntensity={1.2}
          />
        </mesh>

        {/* ── 2. Sloped Front Hood & Nose ───────────────────────────── */}
        <mesh castShadow receiveShadow position={[0, 0.26, -1.35]} rotation={[0.12, 0, 0]}>
          <boxGeometry args={[1.8, 0.22, 1.6]} />
          <meshStandardMaterial
            color={color}
            metalness={0.85}
            roughness={0.2}
          />
        </mesh>

        {/* Carbon Front Splitter */}
        <mesh castShadow position={[0, 0.06, -2.22]}>
          <boxGeometry args={[1.94, 0.06, 0.32]} />
          <meshStandardMaterial
            color="#18181B"
            metalness={0.3}
            roughness={0.7}
          />
        </mesh>

        {/* ── 3. Cockpit & Greenhouse (Tinted Glass) ────────────────── */}
        <mesh castShadow position={[0, 0.58, 0.15]}>
          <boxGeometry args={[1.42, 0.44, 1.85]} />
          <meshStandardMaterial
            color="#09090B"
            metalness={0.9}
            roughness={0.1}
            transparent
            opacity={0.88}
          />
        </mesh>

        {/* Sloped Windshield */}
        <mesh
          castShadow
          position={[0, 0.52, -0.86]}
          rotation={[0.55, 0, 0]}
        >
          <boxGeometry args={[1.38, 0.04, 0.72]} />
          <meshStandardMaterial
            color="#09090B"
            metalness={0.95}
            roughness={0.08}
            transparent
            opacity={0.85}
          />
        </mesh>

        {/* Rear Sloped Glass Hatch */}
        <mesh
          castShadow
          position={[0, 0.48, 1.15]}
          rotation={[-0.45, 0, 0]}
        >
          <boxGeometry args={[1.32, 0.04, 0.8]} />
          <meshStandardMaterial
            color="#09090B"
            metalness={0.9}
            roughness={0.1}
            transparent
            opacity={0.85}
          />
        </mesh>

        {/* ── 4. Racing Livery Decal (Black / Lime Center Stripes) ───── */}
        <mesh position={[0, 0.38, -0.6]}>
          <boxGeometry args={[0.32, 0.02, 3.1]} />
          <meshStandardMaterial
            color={isPlayer ? '#000000' : '#FFFFFF'}
            metalness={0.5}
            roughness={0.4}
          />
        </mesh>

        {/* ── 5. GT Wing Spoiler & Uprights ─────────────────────────── */}
        {/* Left Stanchion */}
        <mesh position={[-0.55, 0.55, 1.95]}>
          <boxGeometry args={[0.04, 0.45, 0.15]} />
          <meshStandardMaterial color="#18181B" roughness={0.6} />
        </mesh>
        {/* Right Stanchion */}
        <mesh position={[0.55, 0.55, 1.95]}>
          <boxGeometry args={[0.04, 0.45, 0.15]} />
          <meshStandardMaterial color="#18181B" roughness={0.6} />
        </mesh>
        {/* Aerodynamic Carbon Wing Blade */}
        <mesh castShadow position={[0, 0.78, 1.98]} rotation={[0.08, 0, 0]}>
          <boxGeometry args={[1.96, 0.05, 0.38]} />
          <meshStandardMaterial
            color="#18181B"
            metalness={0.4}
            roughness={0.6}
          />
        </mesh>

        {/* ── 6. Rear Carbon Diffuser & Dual Exhaust Outlets ─────────── */}
        <mesh position={[0, 0.08, 2.12]}>
          <boxGeometry args={[1.86, 0.18, 0.22]} />
          <meshStandardMaterial color="#18181B" roughness={0.8} />
        </mesh>

        {/* Left Chrome Exhaust Tip */}
        <mesh position={[-0.48, 0.1, 2.22]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.18, 16]} />
          <meshStandardMaterial
            color="#E4E4E7"
            metalness={0.98}
            roughness={0.12}
          />
        </mesh>
        {/* Right Chrome Exhaust Tip */}
        <mesh position={[0.48, 0.1, 2.22]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.18, 16]} />
          <meshStandardMaterial
            color="#E4E4E7"
            metalness={0.98}
            roughness={0.12}
          />
        </mesh>

        {/* ── 7. Lighting Fixtures (Headlights & Taillights) ─────────── */}
        {/* Front Left Projector Headlight */}
        <mesh position={[-0.68, 0.24, -2.12]}>
          <boxGeometry args={[0.3, 0.08, 0.06]} />
          <meshStandardMaterial
            color="#FFFFFF"
            emissive="#FFFFFF"
            emissiveIntensity={2.5}
            roughness={0.1}
          />
        </mesh>
        {/* Front Right Projector Headlight */}
        <mesh position={[0.68, 0.24, -2.12]}>
          <boxGeometry args={[0.3, 0.08, 0.06]} />
          <meshStandardMaterial
            color="#FFFFFF"
            emissive="#FFFFFF"
            emissiveIntensity={2.5}
            roughness={0.1}
          />
        </mesh>

        {/* Rear LED Brake Light Bar */}
        <mesh position={[0, 0.32, 2.14]}>
          <boxGeometry args={[1.72, 0.07, 0.05]} />
          <meshStandardMaterial
            color="#EF4444"
            emissive="#EF4444"
            emissiveIntensity={isBraking ? 4.5 : 1.2}
            roughness={0.2}
          />
        </mesh>

        {/* ── 8. Side Mirrors ───────────────────────────────────────── */}
        <mesh position={[-0.92, 0.44, -0.45]}>
          <boxGeometry args={[0.18, 0.08, 0.12]} />
          <meshStandardMaterial color={color} metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0.92, 0.44, -0.45]}>
          <boxGeometry args={[0.18, 0.08, 0.12]} />
          <meshStandardMaterial color={color} metalness={0.8} roughness={0.2} />
        </mesh>
      </group>

      {/* ── 9. Wheels (Positioned at Chassis Corners) ───────────────── */}
      {/* Front Left Wheel */}
      <WheelMesh
        position={[-0.98, 0.34, -1.35]}
        rotationAngle={wheelRotation}
        isRightSide={false}
      />
      {/* Front Right Wheel */}
      <WheelMesh
        position={[0.98, 0.34, -1.35]}
        rotationAngle={wheelRotation}
        isRightSide={true}
      />
      {/* Rear Left Wheel */}
      <WheelMesh
        position={[-0.98, 0.34, 1.35]}
        rotationAngle={wheelRotation}
        isRightSide={false}
      />
      {/* Rear Right Wheel */}
      <WheelMesh
        position={[0.98, 0.34, 1.35]}
        rotationAngle={wheelRotation}
        isRightSide={true}
      />
    </group>
  )
}
