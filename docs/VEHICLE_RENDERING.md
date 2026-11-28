# Vehicle Rendering & Cosmetic Effects

## 1. Livery Mapping

Each participant in a multiplayer room selects a vehicle chassis and color scheme from their garage. The server includes `vehicleId` in the snapshot, which is mapped to procedural PBR materials in `MultiplayerRaceScene`:

| Livery ID | Name | Primary Body Color | Accent / Underglow |
|-----------|------|--------------------|-------------------|
| `apex-gt` | Apex GT | Neon Lime (`#84cc16`) | Electric Green |
| `phantom-r` | Phantom R | Midnight Purple (`#8b5cf6`) | Ultra Violet |
| `vortex-turbo` | Vortex Turbo | Cyan Blue (`#06b6d4`) | Electric Blue |
| `spectre-s` | Spectre S | Crimson Red (`#ef4444`) | Deep Amber |
| `cyber-sport` | Cyber Sport | Solar Amber (`#f59e0b`) | Solar Yellow |
| `midnight-racer` | Midnight Racer | Stealth Charcoal (`#64748b`) | Slate Blue |

## 2. Dynamic Car Animations

- **Wheel Rotation**: Four independent wheel meshes rotate dynamically based on speed:
  $$\Delta \theta = \frac{v \cdot \Delta t}{r_{\text{wheel}}}$$
- **Brake Lights**: When `player.isStrictBlocked` is true, rear LED tail lights illuminate bright red (`#ff0033`, emission intensity: 3.5), signaling to trailing players that the driver made a typing error.
- **Dynamic Suspension Lean**: During micro-steering adjustments, car bodies lean slightly on the Z-axis to simulate dynamic weight transfer.

## 3. Particle Systems

1. **Dual Exhaust Flames**:
   - Spawned at twin exhaust pipes when player speed is accelerating above 40 WPM.
   - Procedural billboarding quads with additive blending and fiery orange/blue gradient palettes.
2. **Barrier Streak Sparks**:
   - Emitted when approaching tight apex corners at high speeds.
3. **Tire Smoke**:
   - Translucent puff particles emitted when entering error barrier braking.
