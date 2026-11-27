# 3D Rendering Architecture & WebGL Pipeline

## 1. Overview
Wordpace Phase 4 introduces an immersive, real-time 3D motorsport rendering engine for the Competitive Typing Arena. Built on **Three.js** and **React Three Fiber (R3F)**, the rendering engine transforms competitive typing keystrokes into a high-octane circuit race without compromising typing engine determinism, responsiveness, or accessibility.

---

## 2. Decoupled Architecture & Authoritative State
As mandated by Wordpace architectural principles:
- **Zero Simulation Leakage:** The 3D renderer is strictly a passive visualizer. The typing engine (`useTypingSession`, `TypingEngine`) and authoritative race simulator (`RaceSimulation`) run independently on monotonic CPU clocks ($60\text{ Hz}$ tick).
- **Coordinate Mapping Contract:**
  - Track length: $120\text{ m}$ (represented in world units along the negative $Z$ axis: $Z \in [0, -120]$).
  - 5 Sprint Lanes: Lane indices $0 \dots 4$ mapped to $X \in [-7, 7]$:
    $$\text{Lane } i \implies X = (i - 2) \times 3.5\text{ m}$$
  - Vehicle world position:
    $$Z = \text{START\_Z} - (\text{progress} \times \text{TRACK\_LENGTH})$$
  - Frame-Rate Independent Interpolation: Visual smoothing utilizes delta-time exponential easing (`lerp(current, target, 1 - \exp(-12 \times \Delta t))`), guaranteeing identical smoothness at $30\text{ fps}$, $60\text{ fps}$, and $144\text{ fps}$ with zero positional drift or desynchronization.

---

## 3. WebGL Canvas & Scene Graph
The scene is structured under a declarative R3F hierarchy:

```
<RaceCanvas>
  └─ <Canvas> (shadows, gl settings, linear tone mapping, sRGB encoding)
      ├─ <TrackLighting> (ambient night fill, 6 stadium spotlights, PCF soft shadows)
      ├─ <TrackCircuit> (asphalt surface, lane dashes, kerbs, barriers, grandstands, gantry)
      ├─ <RaceCameraRig> (smooth isometric/chase/overhead/cinematic multi-camera system)
      └─ For each participant:
          └─ <SportsCarModel>
              ├─ <ChassisMesh> (metallic carbon/gloss PBR material, aerodynamic lines)
              ├─ <CockpitMesh> (dark tinted glass with fresnel reflections)
              ├─ <SpoilerMesh> & <SplitterMesh> (carbon weave detail)
              ├─ <HeadlightsMesh> & <TaillightsMesh> (emissive bloom materials)
              ├─ 4 × <WheelMesh> (independent spinning rims, brake calipers)
              ├─ <ContactShadow> (sub-car directional shadow)
              ├─ <ExhaustFlames> (dual-core particle jets reacting to WPM)
              ├─ <SparkParticles> (golden burst particles on typing accuracy streaks)
              └─ <TireSmoke> (alpha-blended smoke particles on initial launch)
```

---

## 4. Graphics Presets & Dynamic Scaling
The engine provides 4 graphics tiers and an automatic hardware detector:

| Setting | Low | Medium | High | Ultra |
| :--- | :--- | :--- | :--- | :--- |
| **Max DPR** | 1.0 | 1.25 | 1.5 | 2.0 |
| **Shadows** | Disabled | Basic | PCF Soft | PCF Soft (2048) |
| **Particles** | Minimal (10) | Standard (24) | High (40) | Ultra (60) |
| **PBR Quality** | Basic Phong | Standard PBR | Full Metallic-Roughness | Enhanced Reflections |
| **Target FPS** | $60\text{ fps}$ (mobile) | $60\text{ fps}$ (laptop) | $60\text{ fps}$ (desktop) | $120+\text{ fps}$ (high-end) |

---

## 5. WebGL Fallback & Context Recovery
If a device lacks hardware WebGL support or encounters `webglcontextlost`:
1. `isWebGLAvailable()` pre-flight detection identifies incompatibility before initializing WebGL contexts.
2. An `ErrorBoundary` catches runtime context crashes.
3. The UI smoothly falls back to `RaceRendererFallback`, rendering the verified Phase 3 2D SVG track visualizer with full live race standings and zero game disruption.
4. Users can manually toggle between 3D and 2D visualizers via the viewport HUD toolbar.
