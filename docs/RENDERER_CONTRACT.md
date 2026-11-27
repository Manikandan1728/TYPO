# Wordpace — Renderer Adapter Contract

## Architectural Separation of Concerns

A core requirement of Wordpace is maintaining clean architectural boundaries between the authoritative race simulation state and visual rendering layers.

The visual representation of vehicles, track assets, and motion effects must never manipulate or compute race progress; it only consumes immutable state snapshots.

---

## 1. Adapter Contract Specification

The contract is formally codified in TypeScript: `src/features/racing/adapters/raceRendererAdapter.ts`:

```typescript
export interface RaceRendererAdapter {
  /**
   * Mount renderer into DOM container.
   */
  mount(container: HTMLElement): void

  /**
   * Consume updated race state snapshot to advance animations and positions.
   */
  renderSnapshot(snapshot: RaceStateSnapshot): void

  /**
   * Handle responsive viewport adjustments.
   */
  handleResize(width: number, height: number): void

  /**
   * Clean up WebGL contexts, canvas listeners, and animation loops.
   */
  dispose(): void
}
```

---

## 2. Present vs Future Implementations

### Phase 3: 2D Track Visualizer (`RaceTrackVisualizer.tsx`)
- Pure React + SVG + Tailwind CSS implementation.
- Top-down multi-lane asphalt circuit with start line grid, checkered finish line, dynamic vehicle badges, exhaust boost flames, and live standings.
- Lightweight, zero external dependencies, 60 FPS performance across desktop, tablet, and mobile.

### Phase 4 Implementation: Three.js / React Three Fiber 3D Renderer (`RaceRenderer3D.tsx`)
- High-performance Three.js + R3F WebGL rendering pipeline.
- Procedural aerodynamic GT racing sports cars, rotating 5-spoke wheels, brake discs, and calipers.
- Midnight Grand Prix night circuit: 5 sprint lanes, kerbs, Armco barriers, finish line gantry, 6 floodlight towers, and grandstands.
- Dynamic visual particles: speed-dependent exhaust flames, combo streak sparks, and tire smoke.
- Multi-perspective camera rig: Isometric, Chase, Overhead, and Cinematic.
- Procedural Web Audio API sound synthesizer with speed-dependent pitch shift.
- Graphics quality presets (Low, Medium, High, Ultra, Auto) and seamless fallback to the 2D SVG track visualizer.
- Strict state isolation: visual interpolation only moves toward the authoritative target position and cannot alter race timing, order, or distance.
