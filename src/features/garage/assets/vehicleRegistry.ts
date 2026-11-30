/**
 * Wordpace Vehicle Asset Registry — Phase 9.3
 *
 * Defines procedural model specifications, aerodynamic styling, dimensions,
 * and component placements for all 6 TYPO vehicles.
 *
 * All procedural assets are original TYPO designs.
 * Completely free of any proprietary/trademarked automotive designs.
 */

export interface VehicleAssetSpecification {
  readonly id: string
  readonly name: string
  readonly bodyStyle: 'coupe' | 'track_gt' | 'mid_supercar' | 'stealth_hypercar' | 'prototype_future' | 'flagship_apex'
  readonly dimensions: {
    readonly length: number
    readonly width: number
    readonly height: number
    readonly wheelbase: number
    readonly wheelTrack: number
  }
  readonly aeroFeatures: {
    readonly splitterDepth: number
    readonly rearDiffuserFins: number
    readonly hoodVents: boolean
    readonly sideIntakes: boolean
    readonly roofCanopyStyle: 'standard' | 'low_profile' | 'bubble' | 'fighter_jet'
    readonly wingProfile: 'ducktail' | 'gt_wing' | 'dual_blade' | 'swan_neck' | 'dorsal_fin_wing'
  }
  readonly lighting: {
    readonly headlampShape: 'horizontal_slit' | 'twin_projector' | 'aggressive_blade' | 'matrix_hex'
    readonly taillightShape: 'full_width_lightbar' | 'twin_hex' | 'quad_strip' | 'diffuser_integrated'
  }
}

export const VEHICLE_ASSET_REGISTRY: Record<string, VehicleAssetSpecification> = {
  strike: {
    id: 'strike',
    name: 'STRIKE',
    bodyStyle: 'coupe',
    dimensions: {
      length: 4.25,
      width: 1.84,
      height: 1.05,
      wheelbase: 2.65,
      wheelTrack: 1.62,
    },
    aeroFeatures: {
      splitterDepth: 0.12,
      rearDiffuserFins: 2,
      hoodVents: false,
      sideIntakes: false,
      roofCanopyStyle: 'standard',
      wingProfile: 'ducktail',
    },
    lighting: {
      headlampShape: 'horizontal_slit',
      taillightShape: 'full_width_lightbar',
    },
  },
  vortex: {
    id: 'vortex',
    name: 'VORTEX',
    bodyStyle: 'track_gt',
    dimensions: {
      length: 4.35,
      width: 1.88,
      height: 1.02,
      wheelbase: 2.7,
      wheelTrack: 1.66,
    },
    aeroFeatures: {
      splitterDepth: 0.18,
      rearDiffuserFins: 4,
      hoodVents: true,
      sideIntakes: true,
      roofCanopyStyle: 'low_profile',
      wingProfile: 'gt_wing',
    },
    lighting: {
      headlampShape: 'twin_projector',
      taillightShape: 'full_width_lightbar',
    },
  },
  inferno: {
    id: 'inferno',
    name: 'INFERNO',
    bodyStyle: 'mid_supercar',
    dimensions: {
      length: 4.45,
      width: 1.94,
      height: 0.98,
      wheelbase: 2.72,
      wheelTrack: 1.7,
    },
    aeroFeatures: {
      splitterDepth: 0.22,
      rearDiffuserFins: 4,
      hoodVents: true,
      sideIntakes: true,
      roofCanopyStyle: 'bubble',
      wingProfile: 'dual_blade',
    },
    lighting: {
      headlampShape: 'aggressive_blade',
      taillightShape: 'quad_strip',
    },
  },
  phantom: {
    id: 'phantom',
    name: 'PHANTOM',
    bodyStyle: 'stealth_hypercar',
    dimensions: {
      length: 4.5,
      width: 1.96,
      height: 0.94,
      wheelbase: 2.78,
      wheelTrack: 1.72,
    },
    aeroFeatures: {
      splitterDepth: 0.25,
      rearDiffuserFins: 6,
      hoodVents: true,
      sideIntakes: true,
      roofCanopyStyle: 'fighter_jet',
      wingProfile: 'swan_neck',
    },
    lighting: {
      headlampShape: 'aggressive_blade',
      taillightShape: 'diffuser_integrated',
    },
  },
  nexus: {
    id: 'nexus',
    name: 'NEXUS',
    bodyStyle: 'prototype_future',
    dimensions: {
      length: 4.58,
      width: 1.98,
      height: 0.92,
      wheelbase: 2.82,
      wheelTrack: 1.74,
    },
    aeroFeatures: {
      splitterDepth: 0.28,
      rearDiffuserFins: 6,
      hoodVents: true,
      sideIntakes: true,
      roofCanopyStyle: 'fighter_jet',
      wingProfile: 'swan_neck',
    },
    lighting: {
      headlampShape: 'matrix_hex',
      taillightShape: 'full_width_lightbar',
    },
  },
  apex: {
    id: 'apex',
    name: 'APEX',
    bodyStyle: 'flagship_apex',
    dimensions: {
      length: 4.65,
      width: 2.02,
      height: 0.9,
      wheelbase: 2.85,
      wheelTrack: 1.76,
    },
    aeroFeatures: {
      splitterDepth: 0.32,
      rearDiffuserFins: 8,
      hoodVents: true,
      sideIntakes: true,
      roofCanopyStyle: 'fighter_jet',
      wingProfile: 'dorsal_fin_wing',
    },
    lighting: {
      headlampShape: 'matrix_hex',
      taillightShape: 'diffuser_integrated',
    },
  },
}

export function getVehicleAssetSpec(vehicleId: string): VehicleAssetSpecification {
  return VEHICLE_ASSET_REGISTRY[vehicleId] ?? VEHICLE_ASSET_REGISTRY.strike
}
