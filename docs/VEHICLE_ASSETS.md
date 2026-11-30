# TYPO Vehicle Asset Manifest — Phase 9.3

This document lists all vehicle specifications, visual geometry, materials, and procedural styling in the TYPO garage and racing system.

## 1. Originality & License Notice

- All 3D automotive models, geometries, and shader combinations are **100% original TYPO designs**.
- **Zero copyrighted, trademarked, or proprietary automotive branding** (no Ferrari, Porsche, BMW, Lamborghini, etc.).
- All unlock progression and vehicle IDs strictly match TYPO core specifications.
- **Zero competitive gameplay advantage**: Vehicle choices and cosmetics do not modify typing speed, accuracy, countdowns, authoritative cursor positions, or finish line validations.

---

## 2. Vehicle Registry Specifications

Located at: [`src/features/garage/assets/vehicleRegistry.ts`](file:///C:/Users/MANIKANDAN%20V/OneDrive/Desktop/typo/src/features/garage/assets/vehicleRegistry.ts)

| Vehicle ID | Name | Unlock Level | Body Style | Dimensions ($L \times W \times H$) | Aerodynamics & Styling Profile |
|------------|------|--------------|------------|-----------------------------------|--------------------------------|
| `strike` | STRIKE | Level 1 | Modern Sports Coupe | $4.25\text{m} \times 1.84\text{m} \times 1.05\text{m}$ | Compact entry racer, front carbon lip ($0.12\text{m}$), 2-fin rear diffuser, horizontal slit LED headlights, dual exhaust. |
| `vortex` | VORTEX | Level 5 | Track GT | $4.35\text{m} \times 1.88\text{m} \times 1.02\text{m}$ | Aggressive track racer, front carbon splitter ($0.18\text{m}$), 4-fin diffuser, hood vents, twin projector LED headlights, GT wing. |
| `inferno` | INFERNO | Level 10 | Mid-Engine Supercar | $4.45\text{m} \times 1.94\text{m} \times 0.98\text{m}$ | Low-slung wedge nose, $0.22\text{m}$ splitter, side intakes, bubble cockpit canopy, dual blade carbon wing, quad exhaust. |
| `phantom` | PHANTOM | Level 20 | Stealth Hypercar | $4.50\text{m} \times 1.96\text{m} \times 0.94\text{m}$ | Angular geometric hypercar, $0.25\text{m}$ splitter, 6-fin rear diffuser, fighter-jet canopy, swan-neck carbon wing, integrated diffuser taillights. |
| `nexus` | NEXUS | Level 35 | Prototype Future | $4.58\text{m} \times 1.98\text{m} \times 0.92\text{m}$ | Futuristic prototype hypercar, $0.28\text{m}$ splitter, matrix hexagonal LED array, full-width continuous rear lightbar, quad exhaust. |
| `apex` | APEX | Level 50 | Flagship Le Mans | $4.65\text{m} \times 2.02\text{m} \times 0.90\text{m}$ | Summit flagship hypercar, deep $0.32\text{m}$ carbon splitter, 8-fin ground-effect diffuser, dorsal fin stabilizer, massive Le Mans carbon wing, quad exhaust. |

---

## 3. Showroom Environment & Lighting Architecture

Located at: [`src/features/garage/components/GarageCanvas.tsx`](file:///C:/Users/MANIKANDAN%20V/OneDrive/Desktop/typo/src/features/garage/components/GarageCanvas.tsx) and [`src/features/garage/components/GarageCameraController.tsx`](file:///C:/Users/MANIKANDAN%20V/OneDrive/Desktop/typo/src/features/garage/components/GarageCameraController.tsx)

- **Turntable Platform**:
  - Horizontal oriented cylindrical platform ($\varnothing 8.4\text{m}$, height $0.12\text{m}$) at $y = -0.06\text{m}$.
  - Dark asphalt composite surface (`#151517`, metalness $0.65$, roughness $0.22$).
  - Chamfered perimeter edge with signature TYPO Lime accent ring (`#C6F432`) and 8 radial alignment markers.
- **Lighting Rig**:
  - Studio overhead softbox light ($2.2$ intensity, shadow map $2048 \times 2048$, bias $-0.0001$).
  - 3-point automotive rig: High-angle key light ($5, 6, 4$), cool fill light ($-6, 4, -3$), signature Lime backlight ($0, 4.5, -6$), diffuse ambient ($0.45$).
- **Camera Controller & Presets**:
  - Smooth camera lerping with OrbitControls target coordination.
  - Bounds-aware framing preventing camera clipping through the ground:
    - `isometric`: `[3.4, 1.8, 4.2]`, target $y = 0.55$
    - `front`: `[0, 1.15, -4.6]`, target $y = 0.50$
    - `side`: `[-4.8, 1.25, 0]`, target $y = 0.50$
    - `rear`: `[0, 1.35, 4.8]`, target $y = 0.50$
    - `cinematic`: `[2.9, 0.85, 3.8]`, target $y = 0.45$

---

## 4. Materials & Shaders

Located at: [`src/features/garage/components/AutomotiveMaterials.ts`](file:///C:/Users/MANIKANDAN%20V/OneDrive/Desktop/typo/src/features/garage/components/AutomotiveMaterials.ts)

1. **Automotive Paint (`MeshPhysicalMaterial`)**:
   - Dynamic body color mapping with clearcoat $1.0$, clearcoatRoughness $0.08$, reflectivity $0.9$.
2. **Glasshouse Canopy (`MeshPhysicalMaterial`)**:
   - Obsidian tint (`#08080C`), transmission $0.5$, IOR $1.52$, roughness $0.05$.
3. **Carbon Fiber Aerodynamics (`MeshStandardMaterial`)**:
   - Dark weave finish (`#141416`), metalness $0.5$, roughness $0.35$.
4. **Alloy Wheels & Calipers (`WheelMesh.tsx`)**:
   - High-density rubber tire ($32$ segments, roughness $0.92$).
   - Dynamic spoke count: $5$ (Five Spoke Alloy), $10$ (Deep Mesh), $7$ (Turbine Blade), $3$ (Mono Block).
   - Wheel finishes: Chrome, Gunmetal, Gold, Venom Lime, Carbon.
   - Fixed vented disc brake rotors with performance Lime calipers (`#C6F432`).
