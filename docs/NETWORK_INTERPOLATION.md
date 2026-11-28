# Network Interpolation & Smoothing Architecture

## 1. The Real-Time Problem in Multiplayer Typing Races

In authoritative multiplayer typing races, the server samples player progress at 10 Hz (every 100ms). Rendering vehicles directly at raw snapshot positions would produce visible 10 Hz stuttering ("teleporting cars").

Conversely, purely extrapolating positions into the future risks overshooting: if a player encounters an error barrier and stops, an extrapolator would keep driving the car forward, forcing an unnatural rubber-band snap backward when the next snapshot arrives.

## 2. Bounded Hermite Spline Snapshot Interpolation

Wordpace implements `SnapshotInterpolationBuffer` (`src/features/multiplayer/services/snapshotInterpolationBuffer.ts`):
- **Fixed Render Delay (`INTERPOLATION_OFFSET_MS = 100ms`)**:
  - The local presentation engine renders the past: `renderTime = now - 100ms`.
  - At any point in time, the renderer interpolates between two already-received snapshots `S_prev` and `S_next`, where `S_prev.serverTime <= renderTime <= S_next.serverTime`.
- **Bounded Buffer Window**:
  - **Default Capacity**: `SnapshotInterpolationBuffer` defaults to a bounded circular buffer of `20` snapshots (`maxBufferSize = 20`).
  - **Multiplayer 3D Renderer Capacity**: `MultiplayerRaceRenderer3D` instantiates `new SnapshotInterpolationBuffer(100, 25)` (`25` snapshots) to accommodate 10 Hz periodic + event-triggered bursts without premature eviction.
  - **Capacity vs. Render Delay**: The `100ms` render delay (`interpolationDelayMs = 100`) governs how far behind real time the visual renderer interpolates (`targetRenderTime = now - 100ms`), whereas buffer capacity (`20` / `25`) bounds memory usage to O(1) while retaining ~2.0–2.5 seconds of recent snapshot history at 10 Hz.
- **Hermite Cubic Spline Formula**:
  - Rather than linear interpolation (which has sharp velocity kinks at sample boundaries), positions are interpolated with smooth acceleration:
    $$t = \frac{\text{renderTime} - S_{\text{prev}}.\text{serverTime}}{S_{\text{next}}.\text{serverTime} - S_{\text{prev}}.\text{serverTime}}$$
    $$h_{00}(t) = 2t^3 - 3t^2 + 1, \quad h_{10}(t) = t^3 - 2t^2 + t$$
    $$h_{01}(t) = -2t^3 + 3t^2, \quad h_{11}(t) = t^3 - t^2$$
    $$\text{pos}(t) = h_{00}(t) p_{\text{prev}} + h_{10}(t) m_{\text{prev}} + h_{01}(t) p_{\text{next}} + h_{11}(t) m_{\text{next}}$$
- **Race Isolation & Version Validation**:
  - Stale versions (`snapshot.version <= currentVersion`) are rejected immediately.
  - Snapshots with mismatched `raceId` automatically clear the interpolation buffer to prevent cross-race visual contamination.

## 3. Authoritative Finish-Line Clamp

To preserve absolute competitive integrity:
```typescript
if (!player.isFinished && visualProgress >= 1.0) {
  visualProgress = 0.999
}
```
A car cannot visually cross the finish line or trigger victory fireworks until the server authoritatively marks `isFinished: true`.
