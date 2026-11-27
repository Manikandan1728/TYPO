# Vehicle 3D Geometry, Materials & Liveries

## 1. Procedural Motorsport Asset Philosophy
To comply with copyright, intellectual property, and zero-external-binary constraints, all vehicles and wheel assemblies in Wordpace Phase 4 are procedurally constructed using Three.js native geometries and standard PBR materials. No proprietary 3D models or commercial CAD files are utilized.

---

## 2. Vehicle Geometry Construction (`SportsCarModel.tsx`)
Each GT racing vehicle is modeled at realistic scale ($4.2\text{ m}$ length, $1.8\text{ m}$ width, $1.15\text{ m}$ height):

1. **Chassis & Bodywork:**
   - Streamlined aerodynamic multi-box and wedge topology.
   - Low frontal wedge nose tapering to an aggressive rear diffuser.
   - Front carbon splitter and rear racing GT wing with dual aerodynamic stanchions.
2. **Glass & Cockpit:**
   - Angled canopy with high specular gloss (`roughness: 0.1`, `metalness: 0.9`), deep obsidian tint, and dark interior occlusion.
3. **Lighting Elements:**
   - Dual twin-projector LED headlights with high-intensity cold white emissive materials (`emissiveIntensity: 1.5`).
   - Full-width neon red rear light strip and brake lights that illuminate upon errors or race completion (`emissive: #ff1133`).
4. **Exhaust Assembly:**
   - Twin stainless steel cylindrical exhaust tips centered above the rear carbon diffuser, providing anchor points for particle emitters.
5. **Contact Shadow Plane:**
   - Elliptical ambient occlusion ground disc beneath each vehicle to ground the vehicle visually without heavy shadow-map passes.

---

## 3. Wheel Assembly (`WheelMesh.tsx`)
Each vehicle features 4 independently positioned and rotating wheel assemblies:
- **Treaded Tires:** High-poly black rubber cylinders with subtle roughness (`roughness: 0.85`).
- **5-Spoke Motorsport Rims:** Metallic alloy star rims (`metalness: 0.9`, `roughness: 0.2`).
- **Brake Assemblies:** Drilled steel brake discs with anodized motorsport brake calipers in contrasting accent colors.
- **Dynamic Rotation:** In the R3F render frame loop (`useFrame`), wheels spin at angular velocity:
  $$\omega = \frac{v_{\text{interpolated}}}{r_{\text{wheel}}} \times \Delta t$$
  Wheel spin dynamically matches vehicle ground speed.

---

## 4. Participant Livery System
Five distinct liveries are assigned deterministically across participants:

| Participant | Livery Style | Primary Hex | Accent Hex | Brake Caliper |
| :--- | :--- | :--- | :--- | :--- |
| **Player (You)** | Cyber Lime GT | `#a3e635` | `#0284c7` | Neon Cyan |
| **Bot 1 (Nova)** | Obsidian Cyan | `#38bdf8` | `#a3e635` | Electric Lime |
| **Bot 2 (Apex)** | Crimson Blaze | `#f43f5e` | `#fbbf24` | Racing Gold |
| **Bot 3 (Viper)** | Royal Amethyst | `#a855f7` | `#ec4899` | Fluorescent Pink |
| **Bot 4 (Echo)** | Solar Gold | `#fbbf24` | `#f97316` | Deep Scarlet |

All paint shaders utilize physical metallic roughness (`metalness: 0.65`, `roughness: 0.25`, `clearcoat: 0.5`), reflecting stadium floodlights with dynamic specular highlights.
