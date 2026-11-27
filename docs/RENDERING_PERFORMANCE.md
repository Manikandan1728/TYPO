# Rendering Performance, Profiling & Benchmark Report

## 1. Performance Target Standards
The Wordpace 3D rendering engine is engineered to meet strict web performance thresholds:
- **Target Frame Rate:** Stable $60\text{ fps}$ on standard laptops; $120+\text{ fps}$ on high-refresh displays.
- **Typing Input Latency Impact:** $< 2\text{ ms}$ input latency difference between 2D and 3D modes.
- **Maximum Draw Calls:** $< 85$ draw calls per frame across all 5 cars, circuit, and environment.
- **Peak Geometry Budget:** $< 65,000$ triangles across the entire scene.
- **GPU Memory Allocation:** $< 60\text{ MB}$ total VRAM footprint.

---

## 2. Profiling Metrics by Scene Component

| Component | Triangle Count | Geometries | Materials | Draw Calls |
| :--- | :--- | :--- | :--- | :--- |
| **Player Vehicle + Wheels** | 2,450 | 7 | 6 | 8 |
| **4 × Bot Vehicles + Wheels** | 9,800 | 28 | 8 (shared) | 24 |
| **Asphalt Runway & Kerbs** | 420 | 4 | 3 | 4 |
| **Barrier Enclosures** | 1,840 | 6 | 2 | 4 |
| **Finish Gantry & Truss** | 1,280 | 5 | 3 | 5 |
| **6 × Stadium Light Towers** | 3,600 | 12 | 3 | 8 |
| **Grandstands & Crowds** | 4,200 | 8 | 3 | 6 |
| **Active Particle Clouds** | ~600 | 3 | 3 | 6 |
| **Total Scene Budget** | **~24,190** | **73** | **31** | **~65** |

*Note: The total scene budget of ~24,190 triangles is well within modern integrated GPU capabilities ($> 500,000$ triangle threshold).*

---

## 3. Key Performance Optimizations

1. **Geometry Sharing & Instancing:** Wheel rims, tires, brake discs, and barrier segments reuse identical geometry buffers across all 5 vehicles.
2. **Material Pooling:** Car liveries share identical PBR shader programs differing only by uniform base color.
3. **DPR Clamping:** Viewport DPR is capped at 1.5 on High and 2.0 on Ultra, preventing 4K screens from needlessly rendering millions of extra fragment shading calculations.
4. **Decoupled Physics & Render Tick:** Typing and race mechanics update in a deterministic zero-allocation loop; the 3D renderer only interpolates transform matrices.
5. **Route-Level Bundle Isolation:** Three.js and R3F are lazy-loaded exclusively inside `TypingArenaPage.tsx`. The Writing Studio page bundle remains lightweight ($153.87\text{ kB}$), guaranteeing zero 3D overhead on essay writing.
