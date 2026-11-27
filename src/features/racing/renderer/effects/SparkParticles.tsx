interface SparkParticlesProps {
  readonly active: boolean
}

// Pre-generated static spark distribution to ensure pure deterministic rendering
const STATIC_SPARK_OFFSETS = [
  { x: -0.65, y: 0.32, z: 2.2, size: 0.04, color: '#FBBF24' },
  { x: 0.58, y: 0.45, z: 2.4, size: 0.05, color: '#F59E0B' },
  { x: -0.22, y: 0.28, z: 2.6, size: 0.03, color: '#FBBF24' },
  { x: 0.35, y: 0.52, z: 2.3, size: 0.06, color: '#F59E0B' },
  { x: -0.48, y: 0.38, z: 2.8, size: 0.04, color: '#FBBF24' },
  { x: 0.15, y: 0.24, z: 2.5, size: 0.05, color: '#F59E0B' },
  { x: -0.82, y: 0.42, z: 2.7, size: 0.03, color: '#FBBF24' },
  { x: 0.72, y: 0.36, z: 2.9, size: 0.04, color: '#F59E0B' },
  { x: -0.12, y: 0.58, z: 2.2, size: 0.05, color: '#FBBF24' },
  { x: 0.42, y: 0.29, z: 3.1, size: 0.04, color: '#F59E0B' },
  { x: -0.34, y: 0.48, z: 3.0, size: 0.03, color: '#FBBF24' },
  { x: 0.26, y: 0.35, z: 2.8, size: 0.05, color: '#F59E0B' },
] as const

export function SparkParticles({ active }: SparkParticlesProps) {
  if (!active) return null

  return (
    <group>
      {STATIC_SPARK_OFFSETS.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, p.z]}>
          <boxGeometry args={[p.size, p.size, p.size * 2]} />
          <meshBasicMaterial color={p.color} transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  )
}
