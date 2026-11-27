# Synthesized Web Audio Engine

## 1. Audio Architecture & Design Principles
Wordpace implements a zero-dependency, procedural audio synthesizer built directly on the browser **Web Audio API** (`RaceAudioManager.ts`).

### Advantages:
1. **Zero External File Downloads:** Eliminates $15+\text{ MB}$ of heavy MP3/WAV audio assets.
2. **Zero Audio Lag:** Oscillators start instantaneously with microsecond precision upon keystroke events.
3. **Dynamic Pitch Modulation:** Engine RPM dynamically scales continuously with instantaneous WPM.
4. **Autonomous Autoplay Handling:** Safe audio context initialization on first user interaction prevents browser autoplay blocking.

---

## 2. Sound Effects & Synthesis Parameters

### A. Engine Idle & RPM Throttle
- **Oscillator Type:** Dual sawtooth wave oscillators with low-pass biquad filter.
- **Base Frequency:** $60\text{ Hz}$ deep rumble at idle ($0\text{ WPM}$).
- **Speed Scaling:**
  $$f_{\text{engine}} = 60\text{ Hz} + \min(180\text{ WPM}, \text{currentWpm}) \times 2.2\text{ Hz}$$
  At $100\text{ WPM}$, the engine screams at $280\text{ Hz}$ high-revving motorsport pitch.
- **Filter Cutoff:** Dynamic frequency cutoff opens from $400\text{ Hz}$ to $2200\text{ Hz}$ as speed increases.

### B. Countdown Beeps
- **Preparatory Beeps (3, 2, 1):** Pure sine wave at $440\text{ Hz}$ ($A_4$), duration $0.15\text{ s}$, crisp exponential decay.
- **Launch Chime ("GO!"):** High sine wave at $880\text{ Hz}$ ($A_5$), duration $0.35\text{ s}$, triumphant resonance.

### C. Keystroke Error Audio Cue
- **Sound:** Subtle, non-abrasive soft click with transient pitch drop ($220\text{ Hz} \to 110\text{ Hz}$ over $0.08\text{ s}$).
- **Purpose:** Immediate auditory tactile confirmation of typos without annoying the user.

### D. Exhaust Backfire & Streak Bursts
- **Sound:** Filtered burst noise + low triangle punch ($90\text{ Hz}$) on 25-streak combos.

### E. Victory Fanfare
- **Sound:** Ascending major triad ($C_5 - E_5 - G_5 - C_6$) synthesized upon crossing the finish line.

---

## 3. Audio Controls & Persistence
- Master Mute toggle in viewport HUD.
- Independent Engine SFX volume slider ($0 \dots 100\%$).
- Auto-silencing when browser tab loses focus (`visibilitychange` event).
- Saved in `localStorage` under `wordpace_audio_settings`.
