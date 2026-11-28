# Wordpace Competitive Integrity & Anti-Cheat Specifications

Wordpace enforces strict physical plausibility bounds and server-verified keystroke validation to ensure all persisted competitive race records are legitimate.

## 1. Physical Feat Boundaries

1. **Maximum Physical WPM (> 350 WPM)**:
   - The world record for typing speed on standard English prose falls below 300 WPM in verified competitions. Any racer achieving > 350 Gross, Correct, or Net WPM is flagged (`IMPOSSIBLE_WPM_THRESHOLD_EXCEEDED`).

2. **Sub-second Completion Times**:
   - Racers completing passages longer than 30 characters in less than 1,000ms are flagged (`IMPOSSIBLY_SHORT_FINISH_DURATION`).

3. **Keystroke Burst Frequencies**:
   - Keystroke rates exceeding 45 inputs per second (> 2700 CPM) are flagged (`SUPERHUMAN_KEYSTROKE_BURST_RATE`).

4. **Input-to-Character Ratio**:
   - Completed racers whose correct character keystrokes are strictly less than the passage length are flagged (`INSUFFICIENT_CORRECT_INPUTS_FOR_COMPLETION`).

## 2. Integrity Status Classifications

- `SERVER_VALIDATED`: Full authoritative verification with clean plausibility metrics. Eligible for personal records, casual skill ratings, and future Elo rankings.
- `UNVERIFIED_CLIENT`: Fallback classification for legacy or offline sessions.
- `FLAGGED`: Flagged for review; results are recorded with audit flags and excluded from high scores.
- `INVALIDATED`: Disqualified by administrative or anti-cheat policies.
