# Wordpace — Race Simulation Engine

## Overview

The Wordpace Race Simulation Engine (`src/features/racing/engine/raceEngine.ts`) provides a deterministic, single-player competitive racing experience. It synchronizes the human player's typing keystrokes against simulated computer opponents across multiple lanes.

---

## 1. Race Lifecycle

1. **Initialization (`idle`)**:
   - Generates race participant roster (Player at Lane 0, plus 3 computer opponents in Lanes 1–3).
   - Assigns unique vehicle identifiers, color schemes, car numbers, and target speed profiles.
2. **Countdown (`countdown`)**:
   - Executes a 3-second synchronized visual start grid sequence: `3 -> 2 -> 1 -> GO!`.
   - All participants remain in `waiting` state until lights extinguish.
3. **In Progress (`in_progress`)**:
   - Simulation steps forward via `tickRace(context, deltaSeconds)`.
   - Opponent vehicles advance according to human-like velocity models.
   - Player vehicle advances strictly upon validated typing input.
4. **Finish (`finished`)**:
   - Crossing the finish line (100% passage completion) records finish timestamp and locks finishing rank.
   - Race concludes when all participants cross the line or time expires.

---

## 2. Progress Synchronization

- Vehicle progress is normalized as a continuous scalar from `0.0` (start grid) to `1.0` (checkered flag).
- In strict race mode, player progress equals `cursorIndex / passageCharacterCount`.
- Boost animations (exhaust flames, motion particles) trigger purely as visual feedback when traveling above 40 WPM, preserving strict athletic fairness.

---

## 3. Authoritative Ranking & Tie Breaking

The `rankParticipants` algorithm operates deterministically:
1. First sort key: Finish order timestamp (who crossed 1.0 first).
2. Second sort key: Current progress distance along the track for racers still actively driving.
3. Third sort key: Current instantaneous WPM as secondary tie-break.
