import { useRef } from 'react'
import type * as THREE from 'three'
import { getCosmetic } from '../../../garage/data/cosmeticCatalog'

interface WheelMeshProps {
  readonly position: [number, number, number]
  readonly rotationAngle: number
  readonly isRightSide?: boolean
  readonly wheelStyleId?: string
  readonly wheelColorId?: string
}

export function WheelMesh({
  position,
  rotationAngle,
  isRightSide = false,
  wheelStyleId = 'wheel-five-spoke',
  wheelColorId = 'wheel-color-chrome',
}: WheelMeshProps) {
  const groupRef = useRef<THREE.Group>(null)

  // Resolve wheel style config
  const styleCosmetic = getCosmetic(wheelStyleId)
  const spokeCount = styleCosmetic?.render.spokes ?? 5

  // Resolve wheel color config
  const colorCosmetic = getCosmetic(wheelColorId)
  const rimColor = colorCosmetic?.render.color ?? '#E4E4E7'
  const rimMetalness = colorCosmetic?.render.metalness ?? 0.92
  const rimRoughness = colorCosmetic?.render.roughness ?? 0.15

  // Spoke pattern angles
  const spokeAngles = Array.from({ length: spokeCount }, (_, i) => (i * Math.PI * 2) / spokeCount)

  return (
    <group ref={groupRef} position={position}>
      {/* Rotating Wheel Assembly */}
      <group rotation={[rotationAngle, isRightSide ? Math.PI : 0, 0]}>
        {/* Rubber Tire with Detailed Tread Profile */}
        <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.34, 0.34, 0.22, 32]} />
          <meshStandardMaterial
            color="#141416"
            roughness={0.92}
            metalness={0.05}
          />
        </mesh>

        {/* Outer Rim Lip Ring */}
        <mesh position={[isRightSide ? -0.06 : 0.06, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.23, 0.23, 0.11, 24]} />
          <meshStandardMaterial
            color={rimColor}
            metalness={rimMetalness}
            roughness={rimRoughness}
          />
        </mesh>

        {/* Dynamic Spoke Alloy Rim Pattern */}
        {spokeAngles.map((angle, i) => (
          <mesh
            key={i}
            position={[isRightSide ? -0.07 : 0.07, 0, 0]}
            rotation={[angle, 0, 0]}
          >
            <boxGeometry
              args={[
                0.035,
                spokeCount <= 3 ? 0.38 : 0.36,
                spokeCount >= 10 ? 0.018 : spokeCount === 3 ? 0.045 : 0.026,
              ]}
            />
            <meshStandardMaterial
              color={rimColor}
              metalness={rimMetalness}
              roughness={rimRoughness}
            />
          </mesh>
        ))}

        {/* Center Hub Cap */}
        <mesh position={[isRightSide ? -0.08 : 0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.065, 0.065, 0.04, 16]} />
          <meshStandardMaterial
            color={rimColor}
            metalness={rimMetalness}
            roughness={rimRoughness}
          />
        </mesh>

        {/* Center Hub Accent Lug */}
        <mesh position={[isRightSide ? -0.095 : 0.095, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 0.02, 8]} />
          <meshBasicMaterial color="#C6F432" />
        </mesh>
      </group>

      {/* Non-Rotating Fixed Brake Caliper & Vented Rotor */}
      <group position={[isRightSide ? 0.02 : -0.02, 0, 0]}>
        {/* Brake Disc Rotor */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.22, 0.22, 0.02, 24]} />
          <meshStandardMaterial
            color="#52525B"
            metalness={0.9}
            roughness={0.25}
          />
        </mesh>

        {/* High-Performance Sport Brake Caliper */}
        <mesh position={[0, 0.14, -0.07]}>
          <boxGeometry args={[0.05, 0.12, 0.1]} />
          <meshStandardMaterial
            color="#C6F432"
            roughness={0.3}
            metalness={0.7}
          />
        </mesh>
      </group>
    </group>
  )
}
