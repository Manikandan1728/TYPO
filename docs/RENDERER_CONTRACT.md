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

### Phase 4 Target: Three.js / React Three Fiber 3D Renderer
- When Phase 4 is authorized, a 3D WebGL adapter will implement `RaceRendererAdapter`.
- It will mount a canvas, instantiate 3D low-poly or detailed race car models, rotating wheels, track lighting, dynamic shadows, particle sparks, and cinematic follow-cameras.
- **Zero changes** will be required to the typing engine, metrics calculation, or race simulation state machine when swapping or toggling between 2D and 3D renderers.
