# Race Environment: "Midnight Grand Prix" Circuit

## 1. Environment Concept & Setting
The **Midnight Grand Prix** circuit is designed with a cinematic night aesthetic, evoking modern night-race motorsport venues such as Singapore Marina Bay and Yas Marina Abu Dhabi. The dark asphalt and deep midnight skies (`#090d16` to `#020408`) contrast sharply with high-visibility luminescent racing liveries, neon kerbs, and floodlit stadium architecture.

---

## 2. Track Circuit Geometry (`TrackCircuit.tsx`)
The circuit is modeled as a 5-lane straight-sprint drag & circuit corridor with the following dimensions:

- **Length:** $120\text{ m}$ total running length from starting grid ($Z = 0$) to finish gantry ($Z = -120$).
- **Width:** $20\text{ m}$ total asphalt runway, partitioned into five $3.5\text{ m}$ sprint lanes separated by dashed luminescent white lane markers.
- **Starting Grid:** High-contrast alternating starting boxes with numbered lane markers indicating pole positions.
- **Checkered Finish Line Gantry:**
  - Steel overhead gantry truss structure spanning the entire $20\text{ m}$ track width at $Z = -120$.
  - Alternating black-and-white checkered finish line pavement marking.
  - High-intensity overhead spotlight cluster illuminating the finish line.
- **Rumble Kerbs:** Red-and-white alternating rumble kerbs lining both track edges ($X = \pm 10\text{ m}$) with raised normal depth.
- **Armco Barriers:** Dual-tier galvanized steel barriers providing circuit perimeter safety and casting realistic shadows.
- **Spectator Grandstands:** Elevated multi-tiered grandstands along the straightaway populated with ambient crowd silhouettes and soft backlighting.

---

## 3. Stadium Lighting Design (`TrackLighting.tsx`)
Nighttime racing requires high-visibility illumination without overexposing track features:

1. **Ambient Light:** Deep navy ambient fill (`color: #1e293b`, `intensity: 0.45`) ensuring dark side vehicle panels retain form definition.
2. **Key Directional Floodlight:** High-elevation stadium floodlight (`color: #f8fafc`, `intensity: 1.2`) positioned at $(20, 35, -50)$ with PCF soft shadows configured:
   - Shadow map resolution: $1024 \times 1024$ (High) / $2048 \times 2048$ (Ultra).
   - Shadow bias: $-0.0005$ to eliminate shadow acne.
3. **6 Stadium Light Towers:** Dual-sided steel trellis towers positioned at $Z = -10, -50, -90$ on both sides of the track:
   - Quad-bulb floodlight arrays emitting cold white spotlight cones (`#e2e8f0`).
   - Translucent glowing lens bulbs (`MeshBasicMaterial`).
4. **Atmospheric Night Fog:** Linear distance fog (`color: #0b1120`, `near: 40\text{ m}`, `far: 140\text{ m}`) that seamlessly obscures the track horizon into the midnight skybox.
