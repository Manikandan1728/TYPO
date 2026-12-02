import { useEffect, useMemo, useRef } from 'react'
import type * as THREE from 'three'
import { calculateWheelRotation } from '../../racing/renderer/utils/coordinateMapping'
import { WheelMesh } from '../../racing/renderer/vehicles/WheelMesh'
import {
  createSculptedChassisGeometry,
  createSculptedCanopyGeometry,
} from '../../racing/renderer/vehicles/sculptedBodyGeometry'
import { getVehicle, type VehicleDefinition } from '../data/vehicleCatalog'
import { getCosmetic } from '../data/cosmeticCatalog'
import { getVehicleAssetSpec } from '../assets/vehicleRegistry'
import {
  useAutomotivePaintMaterial,
  useAutomotiveGlassMaterial,
  useCarbonFiberMaterial,
} from './AutomotiveMaterials'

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
  wheelStyleId = 'wheel-five-spoke',
  wheelColorId = 'wheel-color-chrome',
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

  // Resolve vehicle definition and asset specification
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

  const assetSpec = useMemo(() => getVehicleAssetSpec(vehicleId), [vehicleId])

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

  // High-performance materials
  const bodyMaterial = useAutomotivePaintMaterial({
    color: bodyColor,
    metalness,
    roughness,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  })

  const glassMaterial = useAutomotiveGlassMaterial({
    tint: '#08080C',
    opacity: 0.85,
  })

  const carbonMaterial = useCarbonFiberMaterial()

  // Proportions & dimensional scaling
  const { length, width, wheelbase, wheelTrack } = assetSpec.dimensions
  const halfWheelbase = wheelbase / 2
  const halfTrack = wheelTrack / 2

  const chassisGeo = useMemo(() => createSculptedChassisGeometry(width, length), [width, length])
  const canopyGeo = useMemo(() => createSculptedCanopyGeometry(width, length), [width, length])

  useEffect(() => {
    return () => {
      chassisGeo.dispose()
      canopyGeo.dispose()
    }
  }, [chassisGeo, canopyGeo])

  return (
    <group position={position} rotation={rotation}>
      {/* ── Ground Contact Soft Shadow ────────────────────────────────────── */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width * 1.2, length * 1.08]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.65} depthWrite={false} />
      </mesh>

      {/* ── Neon Underglow (Cosmetic Item) ─────────────────────────── */}
      {underglowColor && (
        <group position={[0, 0.04, 0]}>
          <pointLight
            color={underglowColor}
            intensity={underglowIntensity * 2.5}
            distance={2.8}
            decay={2}
          />
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[width * 0.95, length * 0.85]} />
            <meshBasicMaterial
              color={underglowColor}
              transparent
              opacity={0.35}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* ── Suspended Vehicle Body & Aerodynamics ───────────────────── */}
      <group ref={carGroupRef} position={[0, 0.24, 0]} rotation={chassisRotation}>
        {/* 1. Sculpted GT Monocoque Body (Beveled Aerodynamic Profile) */}
        <mesh castShadow receiveShadow geometry={chassisGeo} material={bodyMaterial} />

        {/* 2. Carbon Aerodynamic Side Skirts */}
        <mesh castShadow position={[-width * 0.49, 0.02, 0]} material={carbonMaterial}>
          <boxGeometry args={[0.08, 0.06, length * 0.54]} />
        </mesh>
        <mesh castShadow position={[width * 0.49, 0.02, 0]} material={carbonMaterial}>
          <boxGeometry args={[0.08, 0.06, length * 0.54]} />
        </mesh>

        {/* 3. Carbon Aerodynamic Front Splitter */}
        <mesh
          castShadow
          position={[0, -0.02, -length * 0.48 - assetSpec.aeroFeatures.splitterDepth / 2]}
          material={carbonMaterial}
        >
          <boxGeometry
            args={[width * 1.02, 0.04, 0.28 + assetSpec.aeroFeatures.splitterDepth]}
          />
        </mesh>

        {/* 4. Sculpted Teardrop Glasshouse Canopy */}
        <mesh castShadow receiveShadow geometry={canopyGeo} material={glassMaterial} />

        {/* 5. Aerodynamic Side Mirrors */}
        <mesh castShadow position={[-width * 0.48, 0.38, -length * 0.13]} rotation={[0, 0.2, 0]} material={carbonMaterial}>
          <boxGeometry args={[0.22, 0.08, 0.14]} />
        </mesh>
        <mesh castShadow position={[width * 0.48, 0.38, -length * 0.13]} rotation={[0, -0.2, 0]} material={carbonMaterial}>
          <boxGeometry args={[0.22, 0.08, 0.14]} />
        </mesh>

        {/* 6. Roof Accent Trim (Carbon Livery) */}
        {liveryPattern === 'carbon' && (
          <mesh
            castShadow
            position={[0, 0.65, -length * 0.06]}
            material={carbonMaterial}
          >
            <boxGeometry args={[width * 0.62, 0.03, length * 0.36]} />
          </mesh>
        )}

        {/* 7. Rear Carbon Aerodynamic Diffuser with Vertical Fins */}
        <mesh
          castShadow
          position={[0, 0.03, length * 0.48]}
          material={carbonMaterial}
        >
          <boxGeometry args={[width * 0.96, 0.12, 0.28]} />
        </mesh>

        {/* Diffuser Aero Fins */}
        {Array.from({ length: assetSpec.aeroFeatures.rearDiffuserFins }).map((_, i) => {
          const finSpacing = (width * 0.8) / (assetSpec.aeroFeatures.rearDiffuserFins + 1)
          const finX = -width * 0.4 + (i + 1) * finSpacing
          return (
            <mesh
              key={i}
              position={[finX, -0.04, length * 0.49]}
              material={carbonMaterial}
            >
              <boxGeometry args={[0.02, 0.14, 0.26]} />
            </mesh>
          )
        })}

        {/* 9. High-Intensity LED Headlights */}
        <mesh position={[-width * 0.35, 0.17, -length * 0.47]}>
          <boxGeometry args={[width * 0.18, 0.04, 0.08]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
        <mesh position={[width * 0.35, 0.17, -length * 0.47]}>
          <boxGeometry args={[width * 0.18, 0.04, 0.08]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>

        {/* Headlight Accent DRL Glow (TYPO Signature Lime) */}
        <mesh position={[-width * 0.35, 0.14, -length * 0.475]}>
          <boxGeometry args={[width * 0.19, 0.015, 0.02]} />
          <meshBasicMaterial color="#C6F432" />
        </mesh>
        <mesh position={[width * 0.35, 0.14, -length * 0.475]}>
          <boxGeometry args={[width * 0.19, 0.015, 0.02]} />
          <meshBasicMaterial color="#C6F432" />
        </mesh>

        {/* 10. Continuous LED Taillight Lightbar / Clusters */}
        <mesh position={[0, 0.22, length * 0.485]}>
          <boxGeometry args={[width * 0.88, isBraking ? 0.06 : 0.035, 0.03]} />
          <meshBasicMaterial color={isBraking ? '#FF1E1E' : '#E11D48'} />
        </mesh>

        {/* 11. Rear Spoiler / Aerodynamic Wing */}
        {assetSpec.aeroFeatures.wingProfile !== 'ducktail' && (
          <group position={[0, 0.42, length * 0.42]}>
            {/* Wing Uprights */}
            <mesh position={[-width * 0.28, 0.08, 0]} material={carbonMaterial}>
              <boxGeometry args={[0.03, 0.26, 0.14]} />
            </mesh>
            <mesh position={[width * 0.28, 0.08, 0]} material={carbonMaterial}>
              <boxGeometry args={[0.03, 0.26, 0.14]} />
            </mesh>
            {/* Main Aerofoil Blade */}
            <mesh
              castShadow
              position={[0, 0.22, 0.02]}
              rotation={[-0.06, 0, 0]}
              material={carbonMaterial}
            >
              <boxGeometry args={[width * 1.04, 0.04, 0.32]} />
            </mesh>
            {/* Endplates */}
            <mesh position={[-width * 0.53, 0.24, 0.02]} material={carbonMaterial}>
              <boxGeometry args={[0.02, 0.16, 0.36]} />
            </mesh>
            <mesh position={[width * 0.53, 0.24, 0.02]} material={carbonMaterial}>
              <boxGeometry args={[0.02, 0.16, 0.36]} />
            </mesh>
            {/* Dorsal Fin for APEX Flagship */}
            {assetSpec.aeroFeatures.wingProfile === 'dorsal_fin_wing' && (
              <mesh position={[0, 0.24, -length * 0.15]} material={carbonMaterial}>
                <boxGeometry args={[0.02, 0.24, length * 0.32]} />
              </mesh>
            )}
          </group>
        )}

        {/* 12. Exhaust System */}
        {vehicle.exhaustCount === 4 ? (
          <group position={[0, 0.06, length * 0.485]}>
            {[-0.24, -0.16, 0.16, 0.24].map((x, i) => (
              <mesh key={i} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.04, 0.04, 0.12, 16]} />
                <meshStandardMaterial color="#27272A" metalness={0.95} roughness={0.1} />
              </mesh>
            ))}
          </group>
        ) : (
          <group position={[0, 0.06, length * 0.485]}>
            {[-0.2, 0.2].map((x, i) => (
              <mesh key={i} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.05, 0.05, 0.12, 16]} />
                <meshStandardMaterial color="#27272A" metalness={0.95} roughness={0.1} />
              </mesh>
            ))}
          </group>
        )}

        {/* 13. Dynamic Liveries */}
        {liveryPattern === 'stripe' && (
          <mesh position={[0, 0.32, -length * 0.05]} rotation={[0.03, 0, 0]}>
            <boxGeometry args={[width * 0.16, 0.005, length * 0.75]} />
            <meshStandardMaterial color={liveryColor} roughness={0.2} metalness={0.5} />
          </mesh>
        )}

        {liveryPattern === 'circuit' && (
          <group position={[0, 0.25, 0]}>
            {[-width * 0.25, width * 0.25].map((x, idx) => (
              <mesh key={idx} position={[x, 0, 0]}>
                <boxGeometry args={[0.03, 0.01, length * 0.6]} />
                <meshBasicMaterial color="#C6F432" />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {/* ── 4 Fully Articulated Wheels with Dynamic Styles & Finishes ──── */}
      {/* Front Left */}
      <WheelMesh
        position={[-halfTrack, 0.34, -halfWheelbase]}
        rotationAngle={wheelRotation}
        wheelStyleId={wheelStyleId}
        wheelColorId={wheelColorId}
      />
      {/* Front Right */}
      <WheelMesh
        position={[halfTrack, 0.34, -halfWheelbase]}
        rotationAngle={wheelRotation}
        isRightSide
        wheelStyleId={wheelStyleId}
        wheelColorId={wheelColorId}
      />
      {/* Rear Left */}
      <WheelMesh
        position={[-halfTrack, 0.34, halfWheelbase]}
        rotationAngle={wheelRotation}
        wheelStyleId={wheelStyleId}
        wheelColorId={wheelColorId}
      />
      {/* Rear Right */}
      <WheelMesh
        position={[halfTrack, 0.34, halfWheelbase]}
        rotationAngle={wheelRotation}
        isRightSide
        wheelStyleId={wheelStyleId}
        wheelColorId={wheelColorId}
      />
    </group>
  )
}
