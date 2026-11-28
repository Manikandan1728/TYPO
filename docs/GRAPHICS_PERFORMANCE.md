# Graphics Performance & 60 FPS Target Envelope

## 1. Real-Time Performance Budget

The 3D multiplayer renderer is engineered to maintain steady 60 FPS on typical laptop integrated GPUs (Intel Iris Xe / AMD Radeon Vega) and 120 FPS on dedicated desktop gaming GPUs.

- **Draw Calls**: Batching limits total draw calls to under 45 per frame.
- **Geometry Instancing**: Stadium floodlights and barrier fences share instanced buffer geometries.
- **Zero GC Churn in Render Loop**:
  - `useFrame` callbacks reuse pre-allocated `Vector3`, `Euler`, and `Quaternion` instances.
  - No object allocations occur inside per-frame updates.

## 2. WebGL Context Loss Recovery

The `MultiplayerRaceCanvas` component listens for `webglcontextlost` and `webglcontextrestored`:
- If the GPU driver restarts or throttles, the canvas traps the event, prevents default crash escalation, and displays a graceful notice while falling back to 2D SVG mode.
- Once restored, textures and shaders are re-initialized seamlessly.
