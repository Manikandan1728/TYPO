import { useRef } from 'react'
import type * as THREE from 'three'

interface ExhaustFlamesProps {
  readonly active: boolean
  readonly intensity?: number // 0.0 to 1.0
}

export function ExhaustFlames({ active, intensity = 0.8 }: ExhaustFlamesProps) {
  const leftFlameRef = useRef<THREE.Group>(null)
  const rightFlameRef = useRef<THREE.Group>(null)

  if (!active || intensity <= 0.05) return null

  const flameScale = Math.max(0.2, Math.min(1.5, intensity))

  return (
    <group>
      {/* ── Left Exhaust Flame ──────────────────────────────────────── */}
      <group
        ref={leftFlameRef}
        position={[-0.48, 0.48, 2.32]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[flameScale, flameScale, flameScale]}
      >
        {/* Inner Blue Core */}
        <mesh position={[0, 0.22, 0]}>
          <coneGeometry args={[0.08, 0.45, 12]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.9} />
        </mesh>
        {/* Outer Orange Flame */}
        <mesh position={[0, 0.35, 0]}>
          <coneGeometry args={[0.14, 0.75, 12]} />
          <meshBasicMaterial color="#F97316" transparent opacity={0.7} />
        </mesh>
      </group>

      {/* ── Right Exhaust Flame ─────────────────────────────────────── */}
      <group
        ref={rightFlameRef}
        position={[0.48, 0.48, 2.32]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[flameScale, flameScale, flameScale]}
      >
        {/* Inner Blue Core */}
        <mesh position={[0, 0.22, 0]}>
          <coneGeometry args={[0.08, 0.45, 12]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.9} />
        </mesh>
        {/* Outer Orange Flame */}
        <mesh position={[0, 0.35, 0]}>
          <coneGeometry args={[0.14, 0.75, 12]} />
          <meshBasicMaterial color="#F97316" transparent opacity={0.7} />
        </mesh>
      </group>
    </group>
  )
}
