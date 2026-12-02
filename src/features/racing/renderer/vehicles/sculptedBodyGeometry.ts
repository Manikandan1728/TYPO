import * as THREE from 'three'

/**
 * Creates a smooth, sculpted GT supercar side-profile ExtrudeGeometry
 * centered on X=0, with the front nose pointing toward -Z and rear toward +Z.
 */
export function createSculptedChassisGeometry(width: number, length: number): THREE.ExtrudeGeometry {
  const halfL = length / 2
  const bevel = 0.06
  const innerWidth = Math.max(0.2, width - bevel * 2)

  // Shape is drawn in 2D (x = -Z forward/back, y = height) then rotated -PI/2 around Y
  // Actually: extruding along Z in local space then rotating Y by +PI/2 maps:
  // shape.x -> -Z (front is +halfL in shape.x -> -halfL in Z)
  // shape.y -> +Y (height)
  // extrude depth (Z) -> +X (width)
  const shape = new THREE.Shape()

  // Start at bottom-front splitter tip (shape.x = +halfL -> world Z = -halfL)
  shape.moveTo(halfL * 0.98, 0.0)
  // Front nose lip curving up into low-drag hood
  shape.bezierCurveTo(halfL * 1.02, 0.08, halfL * 0.94, 0.19, halfL * 0.72, 0.24)
  // Sweeping front fender & hood line to windshield base
  shape.bezierCurveTo(halfL * 0.45, 0.30, halfL * 0.28, 0.32, halfL * 0.16, 0.34)
  // Beltline across cockpit doors
  shape.lineTo(-halfL * 0.30, 0.35)
  // Muscular rear haunch over rear wheels
  shape.bezierCurveTo(-halfL * 0.50, 0.40, -halfL * 0.72, 0.41, -halfL * 0.92, 0.37)
  // Kammback rear tail drop
  shape.bezierCurveTo(-halfL * 0.99, 0.35, -halfL * 1.0, 0.22, -halfL * 0.97, 0.08)
  // Rear diffuser undercut
  shape.lineTo(-halfL * 0.88, 0.0)
  // Flat aerodynamic undertray
  shape.lineTo(halfL * 0.98, 0.0)

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: innerWidth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 5,
    curveSegments: 18,
  })

  // Center along extrude axis (local Z -> -innerWidth/2 .. +innerWidth/2)
  geometry.translate(0, 0, -innerWidth / 2)
  // Rotate so shape.x (+front) maps to -Z (Three.js forward) and extrude Z maps to +X
  geometry.rotateY(Math.PI / 2)
  geometry.computeVertexNormals()

  return geometry
}

/**
 * Creates a smooth teardrop glasshouse canopy (windshield + roof + fastback)
 * centered on X=0, matching the sculpted chassis.
 */
export function createSculptedCanopyGeometry(width: number, length: number): THREE.ExtrudeGeometry {
  const halfL = length / 2
  const bevel = 0.05
  const canopyWidth = Math.max(0.2, width * 0.76 - bevel * 2)

  const shape = new THREE.Shape()

  // Base of windshield (shape.x = +halfL * 0.32 -> world Z = -halfL * 0.32)
  shape.moveTo(halfL * 0.32, 0.28)
  // Raked aerodynamic windshield up to roof peak
  shape.bezierCurveTo(halfL * 0.18, 0.48, halfL * 0.05, 0.63, -halfL * 0.06, 0.64)
  // Smooth arched roof into fastback rear glass
  shape.bezierCurveTo(-halfL * 0.25, 0.65, -halfL * 0.48, 0.52, -halfL * 0.68, 0.34)
  // Bottom edge
  shape.lineTo(halfL * 0.32, 0.28)

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: canopyWidth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 5,
    curveSegments: 16,
  })

  geometry.translate(0, 0, -canopyWidth / 2)
  geometry.rotateY(Math.PI / 2)
  geometry.computeVertexNormals()

  return geometry
}
