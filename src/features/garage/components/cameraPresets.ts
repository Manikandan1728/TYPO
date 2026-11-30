import type { CameraPreset } from './GarageCanvas'

export const PRESET_VECTORS: Record<CameraPreset, { pos: [number, number, number]; targetY: number }> = {
  isometric: { pos: [3.4, 1.8, 4.2], targetY: 0.55 },
  front: { pos: [0, 1.15, -4.6], targetY: 0.5 },
  side: { pos: [-4.8, 1.25, 0], targetY: 0.5 },
  rear: { pos: [0, 1.35, 4.8], targetY: 0.5 },
  cinematic: { pos: [2.9, 0.85, 3.8], targetY: 0.45 },
}
