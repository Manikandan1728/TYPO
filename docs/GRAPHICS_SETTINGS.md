# Graphics Presets, Display Scaling & Fallbacks

## 1. Graphics Quality Presets
The graphics configuration module (`graphicsConfig.ts`) exposes 4 manual tiers and an intelligent automatic mode:

```typescript
export type GraphicsPreset = 'low' | 'medium' | 'high' | 'ultra' | 'auto';
```

### Detailed Preset Settings Matrix:

| Preset Feature | Low | Medium | High | Ultra |
| :--- | :--- | :--- | :--- | :--- |
| **Max Device Pixel Ratio (DPR)** | 1.0 | 1.25 | 1.5 | 2.0 |
| **Shadows Enabled** | `false` | `true` | `true` | `true` |
| **Shadow Map Size** | None | $512 \times 512$ | $1024 \times 1024$ | $2048 \times 2048$ |
| **Shadow Type** | None | BasicShadowMap | PCFSoftShadowMap | PCFSoftShadowMap |
| **Particle Count Multiplier** | $0.25\times$ | $0.6\times$ | $1.0\times$ | $1.5\times$ |
| **Post-Processing Bloom** | Disabled | Disabled | Standard | High Quality |
| **Antialiasing** | FXAA / Low | MSAA 2x | MSAA 4x | MSAA 8x |
| **Target Device Class** | Integrated GPU / Mobile | Standard Laptop | Mid-Tier Gaming | Dedicated GPU / 4K |

---

## 2. Hardware Detection (`auto` Mode)
When set to `auto`, the engine checks `navigator.hardwareConcurrency` and WebGL renderer unmasked strings:
- Cores $\le 4$ or mobile user agent $\implies$ **Low / Medium**.
- Cores $6 \dots 8$ $\implies$ **High**.
- Cores $\ge 12$ with dedicated GPU $\implies$ **Ultra**.

---

## 3. Fallback Mechanism (`RaceRendererFallback.tsx`)
In environments where WebGL is unavailable (such as headless servers, virtual machines, or devices with disabled hardware acceleration):
- Clean 2D SVG track visualizer is rendered automatically.
- A user-friendly, non-technical notification explains that 2D mode is active.
- A manual "Switch to 3D" button allows users to retry WebGL initialization at any time.
- All race timers, WPM analytics, typing passage input, and leaderboard statistics remain $100\%$ operational.
