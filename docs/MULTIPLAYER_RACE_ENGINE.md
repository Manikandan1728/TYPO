# Wordpace — Multiplayer Race Engine Architecture (Phase 6.3)

## 1. Architectural Overview

Phase 6.3 establishes the authoritative multiplayer race simulation engine for Wordpace. In competitive esports typing and racing, all state mutations, progress metrics, and rankings must be strictly server-authoritative to guarantee competitive fairness, prevent packet injection / tampering, and provide responsive, jitter-free typing across distributed clients.

```
+--------------------------------------------------------------------------------------------------------+
|                                  WORDPACE AUTHORITATIVE MULTIPLAYER ENGINE                             |
+--------------------------------------------------------------------------------------------------------+
                                                    |
          +-----------------------------------------+-----------------------------------------+
          |                                                                                   |
          v                                                                                   v
+-----------------------------+                                             +-----------------------------------+
|  Socket.IO Real-Time Server |                                             | Authoritative Race Manager        |
|  - session cookie auth      |                                             | - in-memory room & race lifecycle |
|  - Zod payload validation   |                                             | - 105 curated passages selection  |
|  - burst rate-limiting      |                                             | - synchronized 3s countdown       |
|  - 10 Hz snapshot broadcast |                                             | - monotonic sequence ops          |
+-----------------------------+                                             +-----------------------------------+
          |                                                                                   |
          | race:countdown / race:snapshot                                                    | processAuthoritativeInput()
          v                                                                                   v
+-----------------------------+                                             +-----------------------------------+
| Frontend Race Client Hook   |                                             | Pure Deterministic Race Engine    |
| - optimistic prediction     | <------------------------------------------ | - strict mistake blocking         |
| - 20ms debounced flusher    |               reconciliation               | - backspace unblocking            |
| - keypress event listeners  |                                             | - Gross, Correct & Net WPM        |
| - live standings & 2D track |                                             | - deterministic rankings          |
+-----------------------------+                                             +-----------------------------------+
```

---

## 2. Server-Controlled Lifecycle

Races progress through immutable, deterministic lifecycle states:
1. `preparing`: Room host triggers start when $\ge 2$ racers are connected and ready. Server selects a curated passage matching room length and genre parameters, avoiding immediate repetition.
2. `countdown`: Authoritative 3-second countdown (`RACE_COUNTDOWN_DURATION_MS = 3000`). Server sets `officialStartAt` and broadcasts `race:countdown`. All typing inputs are rejected by the server if received before `officialStartAt`.
3. `racing`: Official race underway. Racers stream batched keystrokes (`race:input`). The server processes monotonic sequence numbers, computes live WPM, accuracy, and normalized progress (0.0 to 1.0). Snapshots are broadcast at 10 Hz (every 100ms) or upon significant progress.
4. `finishing`: Triggered when racers cross the finish line (`validatedCursorIndex >= passage.characterCount`). Finish timestamps and official rankings are locked in.
5. `completed`: When all connected active racers finish or the 10-minute deadline expires (`DEFAULT_RACE_TIMEOUT_MS = 600000`), the race completes. Final standings table is broadcast via `race:completed`.
6. `cancelled`: If racers disconnect below the minimum or room dissolves.

---

## 3. Authoritative Keystroke Protocol & Strict Error Barrier

Typing inputs are governed by the strict error barrier model:
- **Optimistic Forward Progress**: Valid keypresses immediately advance the local cursor on the client and are enqueued into an input buffer.
- **Strict Mistake Lockout**: If an incorrect key is pressed:
  - `isStrictBlocked = true` is set.
  - `uncorrectedErrorIndex` is recorded.
  - The typing cursor is locked in place. Subsequent character keypresses increment `incorrectInputs` but **cannot** advance the cursor.
- **Backspace Unlocking**: Pressing `Backspace` clears the strict error barrier (`isStrictBlocked = false`, `corrections++`), allowing the typist to resume forward progress.
- **Server Authoritative Validation**: The server independently verifies every keystroke against the authoritative passage text. If a client packet claims advancement on a character that does not match `passage.text[validatedCursorIndex]`, the server marks the racer blocked and refuses cursor advance.
- **Reconciliation**: On snapshot receipt, if the client prediction diverged from the server cursor or blocked state, the client immediately snaps to the authoritative `validatedCursorIndex` and `isStrictBlocked`.

---

## 4. Competitive Metrics

All official metrics are computed authoritatively on the server from monotonically tracked input counts and exact millisecond timestamps:

$$\text{Gross WPM} = \frac{\text{Total Keypresses} / 5}{\text{Elapsed Minutes}}$$

$$\text{Correct WPM} = \frac{\text{Validated Correct Characters} / 5}{\text{Elapsed Minutes}}$$

$$\text{Net WPM} = \max\left(0, \text{Gross WPM} - \frac{\text{Uncorrected Mistakes}}{\text{Elapsed Minutes}}\right)$$

$$\text{Accuracy \%} = \frac{\text{Correct Inputs}}{\max(1, \text{Total Inputs})} \times 100$$

---

## 5. Ranking Determinism & Tie-Breaking

Participants are ranked deterministically:
1. **Completion**: Finished racers always rank ahead of racers still on track.
2. **Finish Timestamp**: Finished racers are ordered by their authoritative `finishTimestamp` (millisecond precision).
3. **Progress**: Racers still racing are ordered by `progressNormalized` (descending).
4. **Correct WPM**: Tie-breaker on speed.
5. **Accuracy**: Second tie-breaker on precision.
6. **Join Timestamp**: Deterministic resolution on room join order.

---

## 6. Rematch and Lobby Transition

When the Grand Prix finishes:
- Drivers review official standings on the Podium results screen.
- Clicking "Return to Paddock & Rematch" emits `race:returnToLobby`.
- The server clears race timers, unsets all members' ready states, and transitions the room cleanly back to the paddock lobby state.
- A new race can be immediately launched with fresh passage selection and clean sequence counters.
