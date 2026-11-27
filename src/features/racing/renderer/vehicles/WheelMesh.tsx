import { useRef } from 'react'
import type * as THREE from 'three'

interface WheelMeshProps {
  readonly position: [number, number, number]
  readonly rotationAngle: number
  readonly isRightSide?: boolean
}

export function WheelMesh({
  position,
  rotationAngle,
  isRightSide = false,
}: WheelMeshProps) {
  const groupRef = useRef<THREE.Group>(null)

  return (
    <group ref={groupRef} position={position}>
      {/* Rotating Wheel Assembly */}
      <group rotation={[rotationAngle, isRightSide ? Math.PI : 0, 0]}>
        {/* Rubber Tire */}
        <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.34, 0.34, 0.22, 24]} />
          <meshStandardMaterial
            color="#18181B"
            roughness={0.88}
            metalness={0.08}
          />
        </mesh>

        {/* Outer Rim Ring */}
        <mesh position={[isRightSide ? -0.06 : 0.06, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.22, 0.22, 0.12, 18]} />
          <meshStandardMaterial
            color="#E4E4E7"
            metalness={0.92}
            roughness={0.18}
          />
        </mesh>

        {/* 5-Spoke Alloy Rim Pattern */}
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh
            key={i}
            position={[isRightSide ? -0.07 : 0.07, 0, 0]}
            rotation={[(i * Math.PI * 2) / 5, 0, 0]}
          >
            <boxGeometry args={[0.04, 0.36, 0.03]} />
            <meshStandardMaterial
              color="#A1A1AA"
              metalness={0.95}
              roughness={0.15}
            />
          </mesh>
        ))}

        {/* Center Hub Cap */}
        <mesh position={[isRightSide ? -0.08 : 0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.04, 12]} />
          <meshStandardMaterial
            color="#C6F432"
            metalness={0.8}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* Static Brake Disc & Red Caliper (does not rotate with wheel) */}
      <group position={[isRightSide ? 0.03 : -0.03, 0, 0]}>
        {/* Brake Disc */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.24, 0.24, 0.02, 16]} />
          <meshStandardMaterial
            color="#71717A"
            metalness={0.9}
            roughness={0.25}
          />
        </mesh>
        {/* Red Performance Caliper */}
        <mesh position={[0, 0.14, 0.08]}>
          <boxGeometry args={[0.06, 0.1, 0.08]} />
          <meshStandardMaterial
            color="#DC2626"
            metalness={0.6}
            roughness={0.3}
          />
        </mesh>
      </group>
    </group>
  )
}
