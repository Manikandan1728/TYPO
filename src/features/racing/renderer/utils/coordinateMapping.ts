/**
 * World coordinate constants and mapping functions for the 3D Grand Prix circuit.
 */

export const TRACK_CONSTANTS = {
  /** Total sprint length in 3D world meters */
  LENGTH: 120,
  /** Width between lane centers */
  LANE_WIDTH: 3.5,
  /** Total number of sprint lanes */
  NUM_LANES: 5,
  /** Center X offset for 5 lanes: [-7.0, -3.5, 0, 3.5, 7.0] */
  LANE_OFFSET_X: -7.0,
  /** Start line Z coordinate */
  START_Z: 0,
  /** Finish line Z coordinate (running forward into negative Z) */
  FINISH_Z: -120,
  /** Standard wheel radius in meters for rotation math */
  WHEEL_RADIUS: 0.35,
  /** Standard vehicle height offset so tires contact the track surface */
  VEHICLE_Y: 0.38,
} as const

/**
 * Maps a lane index (0 to 4) to its corresponding 3D world X coordinate.
 */
export function mapLaneToX(laneIndex: number): number {
  const clampedLane = Math.max(0, Math.min(TRACK_CONSTANTS.NUM_LANES - 1, laneIndex))
  return TRACK_CONSTANTS.LANE_OFFSET_X + clampedLane * TRACK_CONSTANTS.LANE_WIDTH
}

/**
 * Maps normalized progress (0.0 to 1.0) to world Z coordinate.
 */
export function mapProgressToZ(progress: number, length = TRACK_CONSTANTS.LENGTH): number {
  const clampedProgress = Math.max(0, Math.min(1.0, progress))
  return TRACK_CONSTANTS.START_Z - clampedProgress * length
}

/**
 * Calculate wheel rotation in radians based on world distance traveled.
 */
export function calculateWheelRotation(
  distanceTraveledMeters: number,
  radius = TRACK_CONSTANTS.WHEEL_RADIUS
): number {
  if (radius <= 0) return 0
  return (distanceTraveledMeters / radius) % (Math.PI * 2)
}

/**
 * Calculate subtle chassis pitch tilt based on instantaneous acceleration or braking.
 * Negative pitch = nose up (acceleration squat)
 * Positive pitch = nose down (braking dive)
 */
export function calculatePitchAngle(acceleration: number): number {
  // Clamp pitch to subtle realistic range [-0.04 to +0.05 radians] (~2 degrees)
  const pitch = -acceleration * 0.005
  return Math.max(-0.04, Math.min(0.05, pitch))
}

/**
 * Frame-rate independent linear interpolation.
 */
export function lerp(current: number, target: number, speed: number, deltaSeconds: number): number {
  const factor = 1 - Math.exp(-speed * deltaSeconds)
  return current + (target - current) * factor
}
