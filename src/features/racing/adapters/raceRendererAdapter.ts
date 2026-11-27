import type { RaceStateSnapshot } from '../types/race.types'

/**
 * Clean architectural adapter contract decoupling race simulation state
 * from visual presentation technologies.
 *
 * Current implementation: 2D Track Visualizer (SVG / CSS / Canvas).
 * Phase 4 target: Three.js / React Three Fiber 3D WebGL renderer.
 */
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
