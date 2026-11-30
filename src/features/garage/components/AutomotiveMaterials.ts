import { useMemo } from 'react'
import * as THREE from 'three'

export interface BodyMaterialConfig {
  readonly color: string
  readonly metalness?: number
  readonly roughness?: number
  readonly clearcoat?: number
  readonly clearcoatRoughness?: number
}

export interface GlassMaterialConfig {
  readonly tint?: string
  readonly opacity?: number
}

/**
 * Creates a high-end automotive paint physical material with clearcoat reflections.
 */
export function useAutomotivePaintMaterial({
  color,
  metalness = 0.85,
  roughness = 0.22,
  clearcoat = 1.0,
  clearcoatRoughness = 0.08,
}: BodyMaterialConfig) {
  return useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(color),
      metalness,
      roughness,
      clearcoat,
      clearcoatRoughness,
      reflectivity: 0.9,
    })
  }, [color, metalness, roughness, clearcoat, clearcoatRoughness])
}

/**
 * Automotive tinted glass material.
 */
export function useAutomotiveGlassMaterial({
  tint = '#0B0B10',
  opacity = 0.82,
}: GlassMaterialConfig = {}) {
  return useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(tint),
      metalness: 0.2,
      roughness: 0.05,
      transmission: 0.5,
      transparent: true,
      opacity,
      ior: 1.52,
    })
  }, [tint, opacity])
}

/**
 * Carbon fiber trim material for aerodynamic splitters, diffusers and wings.
 */
export function useCarbonFiberMaterial() {
  return useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color('#141416'),
      metalness: 0.5,
      roughness: 0.35,
    })
  }, [])
}
