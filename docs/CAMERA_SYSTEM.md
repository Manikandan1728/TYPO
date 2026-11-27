# Multi-Perspective Camera System

## 1. Camera System Overview
To satisfy both competitive typing ergonomics and cinematic motorsport immersion, Wordpace provides 4 distinct camera perspectives via `RaceCameraRig.tsx`. Users can switch perspectives instantaneously via viewport buttons or keyboard shortcuts without interrupting their typing flow.

---

## 2. Camera Modes & Coordinate Offsets

| Mode | Offset $(X, Y, Z)$ | Target Offset $(X, Y, Z)$ | Field of View (FOV) | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Isometric (Default)** | $(10, 12, 10)$ | $(0, 0, -4)$ | $45^\circ$ | Clean elevated perspective displaying all 5 lanes with zero occlusion. |
| **Chase (Follow)** | $(0, 2.8, 5.5)$ | $(0, 0.9, -10)$ | $60^\circ$ | Immersive rear-view third-person racing perspective right behind the player's spoiler. |
| **Overhead (Bird's-Eye)** | $(0, 26, 0)$ | $(0, 0, -6)$ | $50^\circ$ | Pure top-down tactical overview of all participant relative positions and gaps. |
| **Cinematic (Dynamic)** | Orbiting Bezier | Vehicle Center | $55^\circ$ | Dramatic low-angle panning for race countdowns and post-race victory podium. |

---

## 3. Smooth Damped Tracking
The camera follows the player vehicle using frame-rate independent exponential interpolation:
$$\mathbf{P}_{\text{cam}}(t + \Delta t) = \mathbf{P}_{\text{cam}}(t) + (\mathbf{P}_{\text{target}} - \mathbf{P}_{\text{cam}}(t)) \times (1 - e^{-k \cdot \Delta t})$$
where damping coefficient $k = 4.5$, eliminating jarring camera snapping while keeping the vehicle centered during rapid bursts of typing speed.

---

## 4. Accessibility & Motion Sensitivity
- **Reduced Motion Support:** Users with vestibular sensitivity or motion sickness can enable the static **Overhead** or **Isometric** cameras.
- **Zero Screen Shake:** Camera shake and violent view tilting are intentionally excluded to maintain a stationary, rock-solid reading target for the typing passage.
- **Persistent Preferences:** The selected camera mode is stored in `localStorage` under `wordpace_camera_mode` and persists across races.
