# Multiplayer 3D Race Architecture

## 1. Overview & Separation of Concerns

Phase 6.4 introduces the presentation-layer 3D racing visualizer for Wordpace multiplayer. The 3D scene is strictly decoupled from the authoritative game logic:
- **Authoritative Server**: Manages passage selection, monotonic sequence validation, character typing accuracy, strict error blocking, authoritative Gross/Correct/Net WPM metrics, and finish placement.
- **Client Presentation**: Reads authoritative 10 Hz `RaceSnapshot` broadcasts, smooths position and velocity via Hermite spline interpolation in `SnapshotInterpolationBuffer`, and renders 2 to 6 realistic GT sports car chassis across designated lanes in a real-time Three.js WebGL scene.

```
       +-------------------------------------------------------------+
       |                  Authoritative Node.js Server                |
       |  - Authoritative RoomManager & RaceManager                  |
       |  - Keystroke validation & strict error barrier              |
       |  - 10 Hz authoritative RaceSnapshot broadcast               |
       +------------------------------+------------------------------+
                                      | WebSocket (Socket.IO)
                                      v
       +-------------------------------------------------------------+
       |                 Client React & Networking Hook              |
       |  - useMultiplayerRace Hook (local optimistic typing)        |
       |  - Monotonic client seq tracking                            |
       |  - Dynamic server reconciliation                            |
       +------------------------------+------------------------------+
                                      | 100ms render delay
                                      v
       +-------------------------------------------------------------+
       |               SnapshotInterpolationBuffer                   |
       |  - Bounded snapshot queue (10 frames)                       |
       |  - Hermite spline smoothing (position + velocity)           |
       |  - Strict finish barrier: visualProgress < 1.0 until done   |
       +------------------------------+------------------------------+
                                      |
                 +--------------------+--------------------+
                 |                                         |
                 v                                         v
   +---------------------------+             +---------------------------+
   |   MultiplayerRaceCanvas   |             |    2D SVG Track Canvas    |
   |   Three.js / React 3 Fiber|             |    Instant Fallback       |
   |   - 2-6 Player Vehicles   |             |    State Preserved        |
   |   - Dynamic 4-Camera Rig  |             +---------------------------+
   |   - Exhaust flames/sparks |
   |   - Procedural Web Audio  |
   +---------------------------+
```

## 2. Component Hierarchy

1. **`MultiplayerRaceRenderer3D`** (`src/features/multiplayer/components/MultiplayerRaceRenderer3D.tsx`):
   - Root presentation container for multiplayer races.
   - Manages camera modes: `chase`, `cockpit` (isometric hood view), `cinematic`, and `overhead`.
   - Houses the top control overlay (audio toggle, 2D fallback switch, graphics settings popover).
   - Houses the bottom telemetry HUD (real-time Speed in WPM, live rank position, and strict error indicator).
2. **`MultiplayerRaceCanvas`** (`src/features/multiplayer/components/MultiplayerRaceCanvas.tsx`):
   - Safe React-Three-Fiber Canvas wrapper with `ErrorBoundary` and automatic WebGL context loss detection.
   - Configured with `powerPreference: 'high-performance'` and hardware-scaled device pixel ratio (`dpr`).
3. **`MultiplayerRaceScene`** (`src/features/multiplayer/components/MultiplayerRaceScene.tsx`):
   - The active 3D world containing:
     - 5-lane Midnight Grand Prix Circuit with neon curbs, asphalt shaders, and floodlights.
     - Multi-vehicle grid: maps each participant in `snapshot.players` to their chosen livery (`apex-gt`, `phantom-r`, `vortex-turbo`, `spectre-s`, `cyber-sport`, `midnight-racer`).
     - Animated car components: rotating wheels, dynamic body lean during steering adjustments, illuminated brake lights upon errors, and driver nameplates.
     - Particle systems: cosmetic dual-exhaust flames during acceleration, streak sparks when scraping barriers, and tire smoke.
     - Audio engine bridge: procedural Web Audio synthesizer playing realistic engine RPM pitches and brake screeches.

## 3. Strict State Decoupling & Finish Integrity

- No race metrics (WPM, accuracy, rank, completion) are calculated inside Three.js or R3F.
- The 3D car's forward progression is purely driven by `interpolator.getInterpolatedSnapshot(renderTime)`.
- Even if visual interpolation extrapolates forward due to network latency, `visualProgress` is strictly clamped to `0.999` until the authoritative server snapshot sets `isFinished: true`. This prevents the "early finish false victory" bug common in client-side racing games.
