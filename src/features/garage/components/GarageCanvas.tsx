import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Suspense } from 'react'
import { CustomizedVehicleModel } from './CustomizedVehicleModel'

export type CameraPreset = 'front' | 'rear' | 'side' | 'isometric' | 'cinematic'

export interface GarageCanvasProps {
  readonly vehicleId: string
  readonly bodyPaintId: string
  readonly wheelStyleId: string
  readonly wheelColorId: string
  readonly liveryId: string
  readonly underglow: string | null
  readonly exhaustEffectId: string | null
  readonly autoRotate?: boolean
  readonly cameraPreset?: CameraPreset
}

const CAMERA_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  isometric: [3.8, 2.2, 5.0],
  front: [0, 1.2, -5.2],
  side: [-5.5, 1.4, 0],
  rear: [0, 1.5, 5.5],
  cinematic: [3.2, 1.0, 4.2],
}

function ShowroomEnvironment() {
  return (
    <>
      {/* Showroom Key Light */}
      <directionalLight
        position={[4, 8, 4]}
        intensity={2.8}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0001}
      />
      {/* Front Fill Light */}
      <directionalLight position={[-4, 4, -4]} intensity={1.2} color="#E0E7FF" />
      {/* Rim Accent Light (Lime Warmth) */}
      <directionalLight position={[0, 6, -5]} intensity={1.5} color="#C6F432" />
      {/* Ambient Floor Glow */}
      <ambientLight intensity={0.4} color="#F8FAFC" />

      {/* Showroom Floor Platform */}
      <mesh receiveShadow position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[6.5, 6.5, 0.2, 64]} />
        <meshStandardMaterial
          color="#151517"
          roughness={0.25}
          metalness={0.7}
        />
      </mesh>

      {/* Outer Floor Ring Indicator */}
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[6.3, 6.45, 64]} />
        <meshBasicMaterial color="#2A2A2E" />
      </mesh>

      {/* Floor Spotlight Grid */}
      {[-2, 0, 2].map((x) =>
        [-2, 0, 2].map((z) => (
          <mesh key={`${x}-${z}`} position={[x * 1.8, 0.005, z * 1.8]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.08, 16]} />
            <meshBasicMaterial color="#C6F432" opacity={0.6} transparent />
          </mesh>
        )),
      )}
    </>
  )
}

export function GarageCanvas({
  vehicleId,
  bodyPaintId,
  wheelStyleId,
  wheelColorId,
  liveryId,
  underglow,
  exhaustEffectId,
  autoRotate = false,
  cameraPreset = 'isometric',
}: GarageCanvasProps) {
  const cameraPos = CAMERA_POSITIONS[cameraPreset] ?? CAMERA_POSITIONS.isometric

  return (
    <div className="relative w-full h-full min-h-[420px] bg-[#0B0B0C] rounded-xl overflow-hidden border border-[#2A2A2E]">
      <Canvas
        shadows
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        camera={{ position: cameraPos, fov: 42, near: 0.1, far: 50 }}
      >
        <color attach="background" args={['#0B0B0C']} />
        <fog attach="fog" args={['#0B0B0C', 10, 28]} />

        <Suspense fallback={null}>
          <ShowroomEnvironment />

          <CustomizedVehicleModel
            vehicleId={vehicleId}
            bodyPaintId={bodyPaintId}
            wheelStyleId={wheelStyleId}
            wheelColorId={wheelColorId}
            liveryId={liveryId}
            underglow={underglow}
            exhaustEffectId={exhaustEffectId}
            staticGarage={true}
            position={[0, 0, 0]}
          />

          <OrbitControls
            enablePan={false}
            enableZoom={true}
            minDistance={2.5}
            maxDistance={8.5}
            minPolarAngle={Math.PI / 8}
            maxPolarAngle={Math.PI / 2.05}
            autoRotate={autoRotate}
            autoRotateSpeed={1.0}
            target={[0, 0.4, 0]}
          />
        </Suspense>
      </Canvas>

      {/* WebGL Overlay Hint */}
      <div className="absolute bottom-3 left-3 flex items-center gap-2 pointer-events-none select-none">
        <span className="text-[11px] font-mono text-[#999999] bg-[#151517]/80 px-2 py-1 rounded border border-[#2A2A2E]">
          Drag to rotate · Scroll to zoom
        </span>
      </div>
    </div>
  )
}
