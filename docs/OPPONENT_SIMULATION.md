# Wordpace — Computer Opponent Simulation

## Overview

The Opponent Simulation Engine (`src/features/racing/engine/opponentEngine.ts`) powers believable, human-like computer opponents for competitive typing races. Rather than moving at a rigid, unnatural constant velocity, opponents exhibit biological cadence, organic speed variation, and simulated hesitation mistakes.

---

## 1. Difficulty Tiers

Wordpace defines 5 distinct opponent skill profiles:

| Tier | Target WPM | WPM Range | Variance | Error Frequency | Description |
|------|------------|-----------|----------|-----------------|-------------|
| **Rookie** | 28–30 WPM | 22–35 WPM | $\pm 4$ WPM | 12%–15% | Frequent pauses, searching for keys, casual typists. |
| **Amateur** | 42–46 WPM | 35–50 WPM | $\pm 5$ WPM | 7%–9% | Steady rhythm with occasional hesitations on symbols. |
| **Pro** | 64–68 WPM | 55–75 WPM | $\pm 6$ WPM | 3%–5% | High consistency, fast touch typing, solid focus. |
| **Elite** | 84–88 WPM | 75–95 WPM | $\pm 4$ WPM | 1.5%–2% | Near-constant cadence, advanced bigram chunking. |
| **Expert** | 110–115 WPM | 100–125 WPM | $\pm 3$ WPM | 0.5%–1% | Grand Prix tier, exceptional speed and mechanical fluency. |

---

## 2. Dynamic Speed Waves & Cadence

To simulate human rhythm, opponent instantaneous speed modulates according to an organic sinusoidal wave offset by a unique per-driver phase:

$$WPM(t) = \text{clamp}\left(WPM_{target} + \sin(1.2 \cdot t + \phi) \cdot \text{Variance},\, WPM_{min},\, WPM_{max}\right)$$

---

## 3. Typo & Hesitation Simulation

At stochastic intervals determined by `errorFrequency`, an opponent experiences a simulated error:
1. Progress advancement temporarily pauses for $200\text{ms}$ to $450\text{ms}$.
2. Instantaneous displayed speed drops to simulate backspacing and re-typing.
3. Upon error clearance, the opponent accelerates back to their target speed wave.
