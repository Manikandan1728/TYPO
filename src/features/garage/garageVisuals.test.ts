import { describe, it, expect } from 'vitest'
import { getVehicleAssetSpec } from './assets/vehicleRegistry'
import { VEHICLE_CATALOG } from './data/vehicleCatalog'
import { COSMETIC_CATALOG } from './data/cosmeticCatalog'
import { PRESET_VECTORS } from './components/cameraPresets'

describe('Phase 9.3: Vehicle Visual Assets and Showroom Verification', () => {
  it('defines asset specifications for all 6 catalog vehicles', () => {
    const catalogIds = VEHICLE_CATALOG.map((v) => v.id)
    expect(catalogIds).toEqual(['strike', 'vortex', 'inferno', 'phantom', 'nexus', 'apex'])

    for (const id of catalogIds) {
      const spec = getVehicleAssetSpec(id)
      expect(spec).toBeDefined()
      expect(spec.id).toBe(id)
      expect(spec.dimensions.length).toBeGreaterThan(4.0)
      expect(spec.dimensions.width).toBeGreaterThan(1.8)
      expect(spec.dimensions.wheelbase).toBeGreaterThan(2.5)
      expect(spec.dimensions.wheelTrack).toBeGreaterThan(1.5)
      expect(spec.aeroFeatures.rearDiffuserFins).toBeGreaterThanOrEqual(2)
    }
  })

  it('provides distinct aerodynamic profiles for flagship vs starter vehicle', () => {
    const strike = getVehicleAssetSpec('strike')
    const apex = getVehicleAssetSpec('apex')

    expect(strike.bodyStyle).toBe('coupe')
    expect(apex.bodyStyle).toBe('flagship_apex')
    expect(apex.dimensions.length).toBeGreaterThan(strike.dimensions.length)
    expect(apex.dimensions.width).toBeGreaterThan(strike.dimensions.width)
    expect(apex.aeroFeatures.splitterDepth).toBeGreaterThan(strike.aeroFeatures.splitterDepth)
    expect(apex.aeroFeatures.rearDiffuserFins).toBeGreaterThan(strike.aeroFeatures.rearDiffuserFins)
  })

  it('contains valid wheel styles and colors in the cosmetic catalog', () => {
    const wheelStyles = COSMETIC_CATALOG.filter((c) => c.category === 'wheel-style')
    const wheelColors = COSMETIC_CATALOG.filter((c) => c.category === 'wheel-color')

    expect(wheelStyles.length).toBeGreaterThanOrEqual(4)
    expect(wheelColors.length).toBeGreaterThanOrEqual(3)

    for (const style of wheelStyles) {
      expect(style.render.spokes).toBeGreaterThan(0)
    }

    for (const color of wheelColors) {
      expect(color.render.color).toMatch(/^#[0-9A-Fa-f]{6}$/)
      expect(color.render.metalness).toBeGreaterThanOrEqual(0)
    }
  })

  it('defines valid camera vectors and target coordinates for all presets', () => {
    const presets = ['isometric', 'front', 'side', 'rear', 'cinematic'] as const

    for (const preset of presets) {
      const vector = PRESET_VECTORS[preset]
      expect(vector).toBeDefined()
      expect(vector.pos.length).toBe(3)
      expect(vector.targetY).toBeGreaterThan(0.2)
      // Camera should never be below floor level (y >= 0.4)
      expect(vector.pos[1]).toBeGreaterThanOrEqual(0.4)
    }
  })

  it('guarantees 0 competitive typing advantage across all cosmetics and vehicles', () => {
    // Every vehicle definition has zero typing multiplier or speed bonus
    for (const vehicle of VEHICLE_CATALOG) {
      const record = vehicle as unknown as Record<string, unknown>
      expect(record.speedMultiplier).toBeUndefined()
      expect(record.wpmBonus).toBeUndefined()
    }

    // Every cosmetic definition has zero typing advantage
    for (const cosmetic of COSMETIC_CATALOG) {
      const record = cosmetic as unknown as Record<string, unknown>
      expect(record.accuracyBoost).toBeUndefined()
      expect(record.speedBonus).toBeUndefined()
    }
  })
})
