# Visual Particle Effects & Real-Time Shaders

## 1. Overview
Wordpace Phase 4 incorporates 3 distinct visual particle systems that transform typing mechanics into visceral motorsport feedback:
1. **Exhaust Flames (`ExhaustFlames.tsx`)**: Reflects instantaneous writing/typing speed (WPM).
2. **Spark Particles (`SparkParticles.tsx`)**: Rewards sustained typing precision and keystroke combos.
3. **Tire Smoke (`TireSmoke.tsx`)**: Signifies launch acceleration and emergency braking on typing errors.

All particle systems are built using GPU-instanced point clusters and pooled sprites for 60 FPS performance across devices.

---

## 2. Exhaust Afterburner Flames (`ExhaustFlames.tsx`)
- **Mechanic:** The flame emitter is positioned at the vehicle's twin rear exhaust tips.
- **Dual-Core Color Model:**
  - Inner Core: Superheated blue-white plasma jet (`#67e8f9` / `#ffffff`) with high emission.
  - Outer Plume: Turbulent orange-red flame cone (`#f97316` / `#ef4444`).
- **Speed-Dependent Flame Dynamics:**
  - $0 \dots 30\text{ WPM}$: Small idle exhaust flicker.
  - $31 \dots 70\text{ WPM}$: Steady blue flame jet extending $0.4\text{ m}$.
  - $71 \dots 100\text{ WPM}$: High-velocity dual jet extending $0.8\text{ m}$ with rapid turbulent jitter.
  - $100+\text{ WPM}$ (Hyperdrive): Extended $1.2\text{ m}$ afterburner plume with backfire particle bursts.
- **Cosmetic Rule Compliance:** Flames are strictly cosmetic; flame length has zero bearing on authoritative race progression.

---

## 3. Golden Streak Sparks (`SparkParticles.tsx`)
- **Mechanic:** When a user achieves a consecutive streak of 10, 20, 30+ correct keystrokes without an error, the car emits golden friction sparks from the rear wheels and underbody diffuser.
- **Visual Appearance:**
  - Cluster of 16–32 golden-amber glowing particle sparks (`#fbbf24`, `#f59e0b`).
  - Realistic ballistic physics with backward trajectory and subtle gravity falloff.
  - Additive blending (`THREE.AdditiveBlending`) creates incandescent light trails against dark asphalt.

---

## 4. Tire Smoke & Error Braking (`TireSmoke.tsx`)
- **Launch Burnout:** When the race countdown strikes "GO!" and the user enters the first valid characters, a billow of white tire smoke expands from the rear drive tires.
- **Error Lockup:** When the user enters an incorrect character, the brake lights flash bright crimson and momentary tire smoke puffs simulate brake lockup before resuming forward momentum.
- **Shader Implementation:** Soft-edged circular billboards with progressive alpha decay and scale expansion ($r \to 3r$).
