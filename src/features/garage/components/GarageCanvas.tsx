import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Suspense, useRef } from 'react'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { CustomizedVehicleModel } from './CustomizedVehicleModel'
import { GarageCameraController } from './GarageCameraController'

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

function ShowroomEnvironment() {
  return (
    <>
      {/* ── Studio Overhead Softbox Lights ────────────────────────── */}
      <directionalLight
        position={[0, 7.5, 0]}
        intensity={2.2}
        color="#FFFFFF"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0001}
      />

      {/* ── 3-Point Automotive Key, Fill & Rim Lighting ────────────── */}
      {/* High-angle Key Light */}
      <directionalLight position={[5, 6, 4]} intensity={2.4} color="#F8FAFC" />

      {/* Cool Fill Light */}
      <directionalLight position={[-6, 4, -3]} intensity={1.5} color="#E0E7FF" />

      {/* Signature TYPO Lime Rim Light */}
      <directionalLight position={[0, 4.5, -6]} intensity={1.8} color="#C6F432" />

      {/* Subtle Warm Rear Hair Light */}
      <directionalLight position={[0, 3.5, 6]} intensity={1.2} color="#CBD5E1" />

      {/* Diffuse Ambient Horizon */}
      <ambientLight intensity={0.45} color="#F1F5F9" />

      {/* ── Turntable Showroom Platform ────────────────────────────── */}
      {/* Flat Cylindrical Turntable (Properly Oriented along Y Axis) */}
      <mesh receiveShadow position={[0, -0.06, 0]}>
        <cylinderGeometry args={[4.2, 4.4, 0.12, 64]} />
        <meshStandardMaterial
          color="#151517"
          roughness={0.22}
          metalness={0.65}
        />
      </mesh>

      {/* Turntable Perimeter Chamfer Trim Ring */}
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.12, 4.2, 64]} />
        <meshBasicMaterial color="#2A2A2E" />
      </mesh>

      {/* Turntable Lime Accent Ring */}
      <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.85, 3.88, 64]} />
        <meshBasicMaterial color="#C6F432" opacity={0.7} transparent />
      </mesh>

      {/* Outer Showroom Floor Infinite Disk */}
      <mesh receiveShadow position={[0, -0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[18, 64]} />
        <meshStandardMaterial
          color="#0B0B0C"
          roughness={0.4}
          metalness={0.3}
        />
      </mesh>

      {/* Subtle Turntable Recessed Alignment Markers */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const angle = (i * Math.PI * 2) / 8
        const x = Math.cos(angle) * 3.4
        const z = Math.sin(angle) * 3.4
        return (
          <mesh key={i} position={[x, 0.005, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.04, 16]} />
            <meshBasicMaterial color="#C6F432" opacity={0.6} transparent />
          </mesh>
        )
      })}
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
  const controlsRef = useRef<OrbitControlsImpl>(null)

  return (
    <div className="relative w-full h-full min-h-[420px] bg-[#0B0B0C] rounded-xl overflow-hidden border border-[#2A2A2E]">
      <Canvas
        shadows
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        camera={{ position: [3.4, 1.8, 4.2], fov: 38, near: 0.1, far: 50 }}
      >
        <color attach="background" args={['#0B0B0C']} />
        <fog attach="fog" args={['#0B0B0C', 9, 22]} />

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

          <GarageCameraController
            cameraPreset={cameraPreset}
            controlsRef={controlsRef}
          />

          <OrbitControls
            ref={controlsRef}
            enablePan={false}
            enableZoom={true}
            minDistance={2.4}
            maxDistance={7.5}
            minPolarAngle={Math.PI / 12}
            maxPolarAngle={Math.PI / 2.05}
            autoRotate={autoRotate}
            autoRotateSpeed={1.0}
            target={[0, 0.5, 0]}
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
