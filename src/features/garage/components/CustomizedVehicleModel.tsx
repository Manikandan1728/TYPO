import { useMemo, useRef } from 'react'
import type * as THREE from 'three'
import { calculateWheelRotation } from '../../racing/renderer/utils/coordinateMapping'
import { WheelMesh } from '../../racing/renderer/vehicles/WheelMesh'
import { getVehicle, type VehicleDefinition } from '../data/vehicleCatalog'
import { getCosmetic } from '../data/cosmeticCatalog'

export interface CustomizedVehicleModelProps {
  readonly vehicleId?: string
  readonly bodyPaintId?: string
  readonly wheelStyleId?: string
  readonly wheelColorId?: string
  readonly liveryId?: string
  readonly underglow?: string | null
  readonly exhaustEffectId?: string | null
  readonly isPlayer?: boolean
  readonly isBraking?: boolean
  readonly distanceTraveled?: number
  readonly pitchAngle?: number
  readonly position?: [number, number, number]
  readonly rotation?: [number, number, number]
  /** When true, wheel rotation is disabled for static garage display */
  readonly staticGarage?: boolean
}

export function CustomizedVehicleModel({
  vehicleId = 'strike',
  bodyPaintId = 'paint-midnight-black',
  wheelStyleId: _wheelStyleId = 'wheel-five-spoke',
  wheelColorId: _wheelColorId = 'wheel-color-chrome',
  liveryId = 'livery-none',
  underglow = null,
  exhaustEffectId: _exhaustEffectId = null,
  isPlayer = true,
  isBraking = false,
  distanceTraveled = 0,
  pitchAngle = 0,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  staticGarage = false,
}: CustomizedVehicleModelProps) {
  const carGroupRef = useRef<THREE.Group>(null)

  // Resolve vehicle definition
  const vehicle: VehicleDefinition = useMemo(() => {
    return (
      getVehicle(vehicleId) ?? {
        id: 'strike',
        name: 'STRIKE',
        tagline: '',
        rarity: 'starter',
        unlockLevel: 1,
        defaultBodyColor: '#1C1C1F',
        accentColor: '#C6F432',
        metalness: 0.75,
        roughness: 0.3,
        bodyVariant: 'compact',
        wingStyle: 'standard',
        exhaustCount: 2,
        description: '',
      }
    )
  }, [vehicleId])

  // Resolve paint cosmetic
  const paintCosmetic = useMemo(() => getCosmetic(bodyPaintId), [bodyPaintId])
  const bodyColor = paintCosmetic?.render.color ?? vehicle.defaultBodyColor
  const metalness = paintCosmetic?.render.metalness ?? vehicle.metalness
  const roughness = paintCosmetic?.render.roughness ?? vehicle.roughness

  // Resolve livery
  const liveryCosmetic = useMemo(() => getCosmetic(liveryId), [liveryId])
  const liveryPattern = liveryCosmetic?.render.pattern ?? 'minimal'
  const liveryColor = liveryCosmetic?.render.color ?? (isPlayer ? '#000000' : '#FFFFFF')

  // Resolve underglow
  const underglowCosmetic = useMemo(() => (underglow ? getCosmetic(underglow) : null), [underglow])
  const underglowColor = underglowCosmetic?.render.emissive ?? null
  const underglowIntensity = underglowCosmetic?.render.emissiveIntensity ?? 1.2

  // Wheel rotation calculation
  const wheelRotation = useMemo(
    () => (staticGarage ? 0 : calculateWheelRotation(distanceTraveled)),
    [distanceTraveled, staticGarage],
  )

  const chassisRotation: [number, number, number] = [pitchAngle, 0, 0]

  // Proportions based on vehicle bodyVariant
  const isWide = vehicle.bodyVariant === 'wide' || vehicle.bodyVariant === 'aggressive'
  const isLow = vehicle.bodyVariant === 'low' || vehicle.bodyVariant === 'apex'
  const chassisScale: [number, number, number] = [isWide ? 1.08 : 1.0, isLow ? 0.92 : 1.0, 1.0]

  return (
    <group position={position} rotation={rotation}>
      {/* ── Ground Contact Shadow ────────────────────────────────────── */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.3, 4.7]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.6} depthWrite={false} />
      </mesh>

      {/* ── Underglow Neon Wash ──────────────────────────────────────── */}
      {underglowColor && (
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.1, 4.2]} />
          <meshBasicMaterial
            color={underglowColor}
            transparent
            opacity={0.45 * underglowIntensity}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* ── Main Suspended Chassis Group ────────────────────────────── */}
      <group ref={carGroupRef} position={[0, 0.38, 0]} rotation={chassisRotation} scale={chassisScale}>
        {/* 1. Aerodynamic Lower Tub */}
        <mesh castShadow receiveShadow position={[0, 0.18, 0]}>
          <boxGeometry args={[1.86, 0.36, 4.3]} />
          <meshStandardMaterial
            color={bodyColor}
            metalness={metalness}
            roughness={roughness}
            envMapIntensity={1.2}
          />
        </mesh>

        {/* 2. Sloped Hood & Front Nose */}
        <mesh castShadow receiveShadow position={[0, 0.26, -1.35]} rotation={[0.12, 0, 0]}>
          <boxGeometry args={[1.8, 0.22, 1.6]} />
          <meshStandardMaterial color={bodyColor} metalness={metalness} roughness={roughness} />
        </mesh>

        {/* Carbon Front Splitter */}
        <mesh castShadow position={[0, 0.06, -2.22]}>
          <boxGeometry args={[1.96, 0.06, 0.34]} />
          <meshStandardMaterial color="#18181B" metalness={0.3} roughness={0.7} />
        </mesh>

        {/* 3. Cockpit & Tinted Greenhouse */}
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
        <mesh castShadow position={[0, 0.52, -0.86]} rotation={[0.55, 0, 0]}>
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
        <mesh castShadow position={[0, 0.48, 1.15]} rotation={[-0.45, 0, 0]}>
          <boxGeometry args={[1.32, 0.04, 0.8]} />
          <meshStandardMaterial
            color="#09090B"
            metalness={0.9}
            roughness={0.1}
            transparent
            opacity={0.85}
          />
        </mesh>

        {/* 4. Livery Decal Layer */}
        {liveryPattern === 'stripe' && (
          <mesh position={[0, 0.39, -0.6]}>
            <boxGeometry args={[0.34, 0.02, 3.1]} />
            <meshStandardMaterial color={liveryColor} metalness={0.5} roughness={0.4} />
          </mesh>
        )}
        {liveryPattern === 'carbon' && (
          <mesh position={[0, 0.38, -1.35]} rotation={[0.12, 0, 0]}>
            <boxGeometry args={[1.78, 0.02, 1.58]} />
            <meshStandardMaterial color="#18181B" metalness={0.2} roughness={0.9} />
          </mesh>
        )}
        {liveryPattern === 'circuit' && (
          <group position={[0, 0.39, -0.5]}>
            <mesh position={[-0.4, 0, 0]}>
              <boxGeometry args={[0.12, 0.02, 2.8]} />
              <meshStandardMaterial
                color={liveryColor}
                emissive={liveryColor}
                emissiveIntensity={0.6}
              />
            </mesh>
            <mesh position={[0.4, 0, 0]}>
              <boxGeometry args={[0.12, 0.02, 2.8]} />
              <meshStandardMaterial
                color={liveryColor}
                emissive={liveryColor}
                emissiveIntensity={0.6}
              />
            </mesh>
          </group>
        )}
        {liveryPattern === 'flame' && (
          <group position={[0, 0.22, 0]}>
            <mesh position={[-0.94, 0, -0.4]}>
              <boxGeometry args={[0.02, 0.2, 1.8]} />
              <meshStandardMaterial color="#F97316" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0.94, 0, -0.4]}>
              <boxGeometry args={[0.02, 0.2, 1.8]} />
              <meshStandardMaterial color="#F97316" metalness={0.6} roughness={0.3} />
            </mesh>
          </group>
        )}

        {/* 5. Rear Wing / Spoiler (Based on vehicle wingStyle) */}
        {vehicle.wingStyle !== 'none' && (
          <group>
            {/* Left Upright */}
            <mesh position={[-0.55, 0.55, 1.95]}>
              <boxGeometry args={[0.04, 0.45, 0.15]} />
              <meshStandardMaterial color="#18181B" roughness={0.6} />
            </mesh>
            {/* Right Upright */}
            <mesh position={[0.55, 0.55, 1.95]}>
              <boxGeometry args={[0.04, 0.45, 0.15]} />
              <meshStandardMaterial color="#18181B" roughness={0.6} />
            </mesh>
            {/* Second Tier Uprights for double wings */}
            {vehicle.wingStyle === 'double' && (
              <mesh position={[0, 0.65, 1.95]}>
                <boxGeometry args={[0.04, 0.45, 0.15]} />
                <meshStandardMaterial color="#18181B" roughness={0.6} />
              </mesh>
            )}
            {/* Wing Blade */}
            <mesh castShadow position={[0, 0.78, 1.98]} rotation={[0.08, 0, 0]}>
              <boxGeometry args={[2.0, 0.05, 0.4]} />
              <meshStandardMaterial
                color={vehicle.accentColor}
                metalness={0.5}
                roughness={0.5}
              />
            </mesh>
          </group>
        )}

        {/* 6. Rear Diffuser & Exhaust Outlets */}
        <mesh position={[0, 0.08, 2.12]}>
          <boxGeometry args={[1.86, 0.18, 0.22]} />
          <meshStandardMaterial color="#18181B" roughness={0.8} />
        </mesh>

        {/* Exhaust Tips (2 or 4) */}
        <mesh position={[-0.48, 0.1, 2.22]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.18, 16]} />
          <meshStandardMaterial color="#E4E4E7" metalness={0.98} roughness={0.12} />
        </mesh>
        <mesh position={[0.48, 0.1, 2.22]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.18, 16]} />
          <meshStandardMaterial color="#E4E4E7" metalness={0.98} roughness={0.12} />
        </mesh>
        {vehicle.exhaustCount === 4 && (
          <>
            <mesh position={[-0.32, 0.1, 2.22]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 0.18, 16]} />
              <meshStandardMaterial color="#E4E4E7" metalness={0.98} roughness={0.12} />
            </mesh>
            <mesh position={[0.32, 0.1, 2.22]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 0.18, 16]} />
              <meshStandardMaterial color="#E4E4E7" metalness={0.98} roughness={0.12} />
            </mesh>
          </>
        )}

        {/* 7. Headlights & Taillights */}
        <mesh position={[-0.68, 0.24, -2.12]}>
          <boxGeometry args={[0.3, 0.08, 0.06]} />
          <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={2.5} />
        </mesh>
        <mesh position={[0.68, 0.24, -2.12]}>
          <boxGeometry args={[0.3, 0.08, 0.06]} />
          <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={2.5} />
        </mesh>
        <mesh position={[0, 0.32, 2.14]}>
          <boxGeometry args={[1.72, 0.07, 0.05]} />
          <meshStandardMaterial
            color="#EF4444"
            emissive="#EF4444"
            emissiveIntensity={isBraking ? 4.5 : 1.2}
          />
        </mesh>

        {/* 8. Side Mirrors */}
        <mesh position={[-0.92, 0.44, -0.45]}>
          <boxGeometry args={[0.18, 0.08, 0.12]} />
          <meshStandardMaterial color={bodyColor} metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0.92, 0.44, -0.45]}>
          <boxGeometry args={[0.18, 0.08, 0.12]} />
          <meshStandardMaterial color={bodyColor} metalness={0.8} roughness={0.2} />
        </mesh>
      </group>

      {/* ── Wheels (4 Corners) ───────────────────────────────────────── */}
      <WheelMesh position={[-0.98, 0.34, -1.35]} rotationAngle={wheelRotation} isRightSide={false} />
      <WheelMesh position={[0.98, 0.34, -1.35]} rotationAngle={wheelRotation} isRightSide={true} />
      <WheelMesh position={[-0.98, 0.34, 1.35]} rotationAngle={wheelRotation} isRightSide={false} />
      <WheelMesh position={[0.98, 0.34, 1.35]} rotationAngle={wheelRotation} isRightSide={true} />
    </group>
  )
}
