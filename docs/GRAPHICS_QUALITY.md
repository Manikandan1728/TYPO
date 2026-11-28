# Graphics Quality Matrix & 2D Fallback Architecture

## 1. Quality Presets

Wordpace provides 4 explicit graphics quality tiers plus an intelligent `Auto` mode:

| Setting | Low | Medium | High | Ultra |
|---------|-----|--------|------|-------|
| Target DPR | `1.0` | `1.0` | `1.5` | `Math.min(window.devicePixelRatio, 2.0)` |
| Shadows | Off | Basic (1024x1024) | PCF Soft (2048x2048) | PCF Soft (4096x4096) |
| Post-Processing | None | None | Bloom + ACESFilmic | Bloom + ACESFilmic + DoF |
| Particles | Off | Minimal (20 max) | Standard (60 max) | Cinematic (150 max) |
| Antialiasing | FXAA | FXAA | SMAA | MSAA 4x |

## 2. Instantaneous 2D SVG Fallback

If WebGL is unavailable, crashes, or the user clicks "2D Mode" in the top bar:
- The 3D Canvas unmounts smoothly.
- The 2D SVG Track visualizer mounts in the same container.
- **Zero Race Disruption**: Socket connections, typing focus, keystroke buffer, and server validation continue uninterrupted without losing a single keystroke.
- Switching back to 3D instantly re-attaches the camera to the player's vehicle at its current track progression.
