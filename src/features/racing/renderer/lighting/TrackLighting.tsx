interface TrackLightingProps {
  readonly enableShadows?: boolean
}

export function TrackLighting({ enableShadows = true }: TrackLightingProps) {
  return (
    <group>
      {/* ── 1. Night Sky Hemisphere & Ambient Fill (for glossy clearcoat reflections) ── */}
      <hemisphereLight args={['#38BDF8', '#090A0F', 0.95]} />
      <ambientLight color="#1E293B" intensity={0.75} />

      {/* ── 2. Primary Stadium Floodlight (Casts Soft Shadows) ──────── */}
      <directionalLight
        position={[18, 28, -25]}
        intensity={2.6}
        color="#F8FAFC"
        castShadow={enableShadows}
        shadow-mapSize-width={enableShadows ? 2048 : 512}
        shadow-mapSize-height={enableShadows ? 2048 : 512}
        shadow-camera-near={1}
        shadow-camera-far={120}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.0005}
      />

      {/* ── 3. Cool Rim / Fill Floodlight for Car Silhouette Highlights ─ */}
      <directionalLight
        position={[-18, 22, 20]}
        intensity={1.35}
        color="#93C5FD"
        castShadow={false}
      />

      {/* ── 4. Secondary Mid-Track Floodlight ───────────────────────── */}
      <directionalLight
        position={[-18, 26, -80]}
        intensity={1.9}
        color="#E2E8F0"
        castShadow={false}
      />

      {/* ── 4. Finish Line Accent Illumination ──────────────────────── */}
      <directionalLight
        position={[0, 16, -115]}
        intensity={1.2}
        color="#C6F432"
        castShadow={false}
      />

      {/* ── 5. Atmospheric Night Fog ────────────────────────────────── */}
      <fog attach="fog" args={['#090A0F', 30, 140]} />
    </group>
  )
}
