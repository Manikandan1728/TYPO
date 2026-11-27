import { useMemo } from 'react'

interface TireSmokeProps {
  readonly active: boolean
}

export function TireSmoke({ active }: TireSmokeProps) {
  const puffs = useMemo(() => {
    return [
      { x: -0.98, y: 0.25, z: 1.8, size: 0.35 },
      { x: -1.05, y: 0.35, z: 2.3, size: 0.45 },
      { x: 0.98, y: 0.25, z: 1.8, size: 0.35 },
      { x: 1.05, y: 0.35, z: 2.3, size: 0.45 },
    ]
  }, [])

  if (!active) return null

  return (
    <group>
      {puffs.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, p.z]}>
          <sphereGeometry args={[p.size, 8, 8]} />
          <meshBasicMaterial color="#E2E8F0" transparent opacity={0.25} />
        </mesh>
      ))}
    </group>
  )
}
