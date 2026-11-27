# Wordpace — Typing Engine Architecture

## Overview

The Wordpace Typing Engine (`src/features/typing/engine/typingEngine.ts`) is a pure, deterministic, framework-agnostic domain engine designed for competitive speed typing and precision practice.

It is completely decoupled from React component lifecycles, DOM rendering, and game loops, allowing for testability, deterministic replays, and predictable state transitions.

---

## 1. State Machine & Types

The typing session follows a defined state lifecycle:
```
[idle] ──> [configured] ──> [ready] ──> [countdown] ──> [running] ──> [completed]
                                               │              │
                                               └── [paused] ──┴──> [time_expired] / [abandoned]
```

### Character States
Each character within a passage transitions through states:
- `untyped`: Baseline initial state, rendered in subtle muted typography.
- `correct`: Matching keystroke entered by user, rendered in clean bright white.
- `incorrect`: Mismatched keystroke entered, highlighted with rose background and underline.
- `corrected`: Character previously entered erroneously, then cleared via backspace and restruck.
- `extra`: Additional characters typed beyond the boundary of a given word before pressing space.

---

## 2. Error Policies

Wordpace supports two distinct operational modes:

### A. Practice Mode (`practice`)
- Free advancement: typing continues even if characters are incorrect.
- Errors remain visibly highlighted to encourage self-correction.
- Uncorrected errors are tracked and penalize Net WPM.

### B. Strict Race Mode (`strict_race`)
- Immediate blockage upon error: if a mismatched key is struck, `strictBlocked` flag becomes `true`.
- Subsequent keystrokes are rejected until the user strikes `Backspace` to clear the erroneous character.
- Vehicle advancement in the competitive race engine is strictly coupled to validated correct input.

---

## 3. Keystroke Dispatch & Paste Protection

- Pure reducer function: `processKeystroke(state: TypingEngineState, key: string, timestamp: number): TypingEngineState`.
- Single character validation: printable keys (`key.length === 1`) and `Backspace`.
- All non-printable modifier/navigation keys (`Shift`, `Control`, `Alt`, `Meta`, `CapsLock`, `Arrow*`) are cleanly filtered out without side effects.
- Direct clipboard paste insertion is barred from awarding mechanical keystroke progress; progress requires validated sequential key events.

---

## 4. Passage Library

The engine is backed by `src/features/typing/data/passages.ts`, comprising 105 completely original, verified passages categorized into:
- 8 Genres: Technology, Science, General Motorsport, Philosophy, Academic, Nature, Business, Literature.
- 4 Length tiers: Short (20-40 words), Medium (40-80 words), Long (80-140 words), Extended (140+ words).
- Deterministic Mulberry32 seeded PRNG (`createMulberry32(seed)`) ensures that given any race seed, every participant across all lanes is guaranteed the exact same passage.
