import { useMemo } from 'react'
import { TRACK_CONSTANTS } from '../utils/coordinateMapping'

export function TrackCircuit() {
  const trackLength = 150 // Extended to provide run-off before start and after finish
  const trackWidth = 20
  const zCenter = -60

  // Generate dashed lane divider lines for 4 dividers between 5 lanes
  const laneDividers = useMemo(() => {
    const dividers: number[] = [-5.25, -1.75, 1.75, 5.25]
    return dividers
  }, [])

  // Generate track floodlight tower positions
  const towerPositions = useMemo(() => {
    return [
      [-12.5, 0, -10],
      [-12.5, 0, -60],
      [-12.5, 0, -110],
      [12.5, 0, -10],
      [12.5, 0, -60],
      [12.5, 0, -110],
    ] as const
  }, [])

  return (
    <group>
      {/* ── 1. Main Asphalt Surface ──────────────────────────────────── */}
      <mesh receiveShadow position={[0, -0.01, zCenter]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[trackWidth, trackLength]} />
        <meshStandardMaterial
          color="#121214"
          roughness={0.85}
          metalness={0.12}
        />
      </mesh>

      {/* ── 2. Run-off Grass / Terrain Margins ───────────────────────── */}
      <mesh position={[-25, -0.02, zCenter]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, trackLength]} />
        <meshStandardMaterial color="#0A0C0A" roughness={0.95} />
      </mesh>
      <mesh position={[25, -0.02, zCenter]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, trackLength]} />
        <meshStandardMaterial color="#0A0C0A" roughness={0.95} />
      </mesh>

      {/* ── 3. White Dashed Lane Dividers ───────────────────────────── */}
      {laneDividers.map((xPos, idx) => (
        <group key={idx} position={[xPos, 0.005, zCenter]}>
          {Array.from({ length: 30 }).map((_, dIdx) => (
            <mesh
              key={dIdx}
              position={[0, 0, -trackLength / 2 + dIdx * 5 + 2.5]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[0.15, 2.5]} />
              <meshBasicMaterial color="#FFFFFF" opacity={0.65} transparent />
            </mesh>
          ))}
        </group>
      ))}

      {/* ── 4. Starting Grid Markings (Z = 0) ───────────────────────── */}
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[trackWidth, 0.4]} />
        <meshBasicMaterial color="#FFFFFF" opacity={0.9} />
      </mesh>
      {/* Individual Grid Slots */}
      {[-7.0, -3.5, 0, 3.5, 7.0].map((x, i) => (
        <mesh key={i} position={[x, 0.007, 0.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.4, 0.2]} />
          <meshBasicMaterial color="#C6F432" opacity={0.8} />
        </mesh>
      ))}

      {/* ── 5. Finish Line Gantry & Checkered Markings (Z = -120) ───── */}
      {/* Checkered pattern strip on track */}
      <mesh position={[0, 0.008, TRACK_CONSTANTS.FINISH_Z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[trackWidth, 2.0]} />
        <meshStandardMaterial
          color="#FFFFFF"
          roughness={0.4}
        />
      </mesh>
      {/* Dark checker squares overlay */}
      {Array.from({ length: 16 }).map((_, i) => (
        <mesh
          key={i}
          position={[-trackWidth / 2 + i * 1.25 + 0.625, 0.009, TRACK_CONSTANTS.FINISH_Z - 0.5]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[1.25, 1.0]} />
          <meshBasicMaterial color="#000000" />
        </mesh>
      ))}
      {Array.from({ length: 16 }).map((_, i) => (
        <mesh
          key={i}
          position={[-trackWidth / 2 + i * 1.25 + 1.25, 0.009, TRACK_CONSTANTS.FINISH_Z + 0.5]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[1.25, 1.0]} />
          <meshBasicMaterial color="#000000" />
        </mesh>
      ))}

      {/* Finish Overhead Truss Gantry */}
      <group position={[0, 0, TRACK_CONSTANTS.FINISH_Z]}>
        {/* Left Gantry Pillar */}
        <mesh position={[-11, 4, 0]} castShadow>
          <boxGeometry args={[0.6, 8, 0.6]} />
          <meshStandardMaterial color="#27272A" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* Right Gantry Pillar */}
        <mesh position={[11, 4, 0]} castShadow>
          <boxGeometry args={[0.6, 8, 0.6]} />
          <meshStandardMaterial color="#27272A" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* Overhead Banner Truss */}
        <mesh position={[0, 7.5, 0]} castShadow>
          <boxGeometry args={[23, 1.4, 0.8]} />
          <meshStandardMaterial color="#18181B" metalness={0.8} roughness={0.4} />
        </mesh>
        {/* "FINISH" Signage Display */}
        <mesh position={[0, 7.5, 0.42]}>
          <planeGeometry args={[12, 1.0]} />
          <meshBasicMaterial color="#C6F432" />
        </mesh>
      </group>

      {/* ── 6. Red & White Curbs Lining Track Shoulders ─────────────── */}
      {/* Left Shoulder Curb */}
      <mesh position={[-10.4, 0.04, zCenter]}>
        <boxGeometry args={[0.8, 0.08, trackLength]} />
        <meshStandardMaterial color="#DC2626" roughness={0.6} />
      </mesh>
      {/* Right Shoulder Curb */}
      <mesh position={[10.4, 0.04, zCenter]}>
        <boxGeometry args={[0.8, 0.08, trackLength]} />
        <meshStandardMaterial color="#DC2626" roughness={0.6} />
      </mesh>

      {/* ── 7. Steel Armco Crash Barriers ───────────────────────────── */}
      <mesh position={[-11.2, 0.6, zCenter]}>
        <boxGeometry args={[0.2, 0.8, trackLength]} />
        <meshStandardMaterial color="#A1A1AA" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[11.2, 0.6, zCenter]}>
        <boxGeometry args={[0.2, 0.8, trackLength]} />
        <meshStandardMaterial color="#A1A1AA" metalness={0.85} roughness={0.25} />
      </mesh>

      {/* ── 8. Stadium Floodlight Masts & Fixtures ──────────────────── */}
      {towerPositions.map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]}>
          {/* Steel Lattice Mast */}
          <mesh position={[0, 7, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.5, 14, 8]} />
            <meshStandardMaterial color="#3F3F46" metalness={0.7} roughness={0.4} />
          </mesh>
          {/* Floodlight Head Fixture */}
          <mesh position={[0, 14, 0]}>
            <boxGeometry args={[2.5, 1.2, 0.6]} />
            <meshStandardMaterial
              color="#F8FAFC"
              emissive="#FFFFFF"
              emissiveIntensity={3.5}
            />
          </mesh>
        </group>
      ))}

      {/* ── 9. Covered Grandstands with Cheering Crowds ──────────────── */}
      <group position={[17.5, 0, -50]}>
        {/* Tiered Concrete Seating */}
        <mesh position={[0, 2.5, 0]}>
          <boxGeometry args={[8, 5, 80]} />
          <meshStandardMaterial color="#27272A" roughness={0.9} />
        </mesh>
        {/* Cantilevered Roof Canopy */}
        <mesh position={[-1, 6.2, 0]} rotation={[0, 0, -0.15]}>
          <boxGeometry args={[10, 0.3, 84]} />
          <meshStandardMaterial color="#18181B" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>

      {/* ── 10. Wordpace Sponsor Boards Along Barriers ───────────────── */}
      {[-20, -50, -80].map((z, idx) => (
        <group key={idx}>
          <mesh position={[-11.25, 1.4, z]}>
            <planeGeometry args={[8, 0.8]} />
            <meshBasicMaterial color="#0B0B0C" />
          </mesh>
          <mesh position={[11.25, 1.4, z]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[8, 0.8]} />
            <meshBasicMaterial color="#0B0B0C" />
          </mesh>
        </group>
      ))}
    </group>
  )
}
