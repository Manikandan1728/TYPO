# Writing Engine Architecture — Wordpace

This document describes the internal engineering architecture and lifecycle mechanics of the Intelligent Writing Studio in Wordpace.

---

## 1. Overview & Separation of Concerns

The Writing Studio is designed around a strict unidirectional data flow and domain engine separation:

```
┌─────────────────────────────────────────────────────────────┐
│                       React UI                              │
│   (SessionSetup, EssayEditor, SessionTimer, WritingMetrics) │
└─────────────▲───────────────────────────────▲───────────────┘
              │                               │
┌─────────────┴─────────────┐   ┌─────────────┴───────────────┐
│     useWritingSession     │   │      useDraftAutosave       │
│       (Orchestrator)      │   │    (Debounced Persistence)  │
└──────▲──────────────▲─────┘   └─────────────▲───────────────┘
       │              │                       │
┌──────┴────────┐  ┌──┴────────────┐   ┌──────┴───────────────┐
│ sessionEngine │  │ metricsEngine │   │  writingRepository   │
│(State Machine)│  │ & timerEngine │   │   (Local / Cloud)    │
└───────────────┘  └───────────────┘   └──────────────────────┘
```

The pure domain logic (`metricsEngine`, `timerEngine`, `sessionEngine`, `textStatistics`) is completely decoupled from React DOM rendering, ensuring fast execution, high testability, and zero UI lockup even with large documents (>5,000 words).

---

## 2. Deterministic State Machine

The session lifecycle is governed by the state machine in `src/features/writing/engine/sessionEngine.ts`:

```
                 ┌───────────┐
                 │   idle    │
                 └─────┬─────┘
                       │
                 ┌─────▼─────┐
                 │configured │
                 └─────┬─────┘
                       │
                 ┌─────▼─────┐
                 │   ready   │
                 └─────┬─────┘
                       │ (startSession)
                 ┌─────▼─────┐
           ┌────►│  running  │◄────┐
(pause)    │     └─────┬─────┘     │ (resume)
           │           │           │
     ┌─────┴─────┐     │     ┌─────┴─────┐
     │  paused   │     │     │time_expired
     └─────┬─────┘     │     └─────┬─────┘
           │           │           │
           └───────────┼───────────┘
                       │ (submitSession)
                 ┌─────▼─────┐
                 │ submitted │ (Terminal)
                 └───────────┘
```

### State Definitions & Permitted Transitions

| State | Allowed Next States | Description |
|---|---|---|
| `idle` | `configured` | Initial launch state; no active session or draft |
| `configured` | `ready`, `idle` | User has set category, difficulty, duration |
| `ready` | `running`, `configured`, `abandoned` | Topic selected and ready to start timer |
| `running` | `paused`, `time_expired`, `submitted`, `abandoned` | Active composition with running timer |
| `paused` | `running`, `submitted`, `abandoned` | Timer suspended; typing disabled |
| `time_expired` | `submitted`, `abandoned` | Time limit reached; essay frozen for submission |
| `submitted` | `idle`, `configured` | Essay submitted; final metrics frozen in report |
| `abandoned` | `idle`, `configured` | Current session discarded |

### Transition Guards

1. **Duplicate Submission Guard**: An essay can only be submitted once. Submitting immediately stops the timer, saves the completed record to `wordpace_completed_sessions_v1`, and purges the active draft.
2. **Strict Practice Mode**: When `strictMode` is enabled in configuration, `canPause` returns `false`, preventing users from pausing during timed exam practice.
3. **Empty Submission Guard**: `canSubmit` requires non-whitespace content. If content has fewer than 20 words, a confirmation dialog appears to prevent accidental early submission.

---

## 3. High-Precision Monotonic Timer (`WritingTimer`)

To prevent timer drift caused by browser tab throttling, sleep states, or OS background suspension, the `WritingTimer` relies exclusively on high-resolution wall-clock timestamps:

- `startTime`: Timestamp when the session first commenced.
- `pauseStartTime`: Timestamp when a pause occurred.
- `totalPausedDurationMs`: Cumulative paused time.
- Net elapsed time formula:
  $$\text{netElapsedMs} = \max(0, \text{now} - \text{startTime} - \text{totalPausedDurationMs} - \text{currentPauseDelta})$$

### Active Writing vs. Idle Time

- Active writing time is accumulated upon keyboard input events (`recordTypingEvent`).
- When the delta between consecutive keystrokes is $\le \text{inactivityThresholdMs}$ (5,000ms), the delta is credited to active writing time.
- If the delta exceeds 5 seconds, the user is considered idle (thinking, outlining, or resting), and the surplus time is categorized as idle time.

---

## 4. Input & Event Handling

- **IME Composition**: Uses native textarea inputs that naturally support complex multi-byte IME composition (Japanese, Chinese, Korean) without premature keystroke splitting.
- **Pasted Text Isolation**: Paste events are intercepted via `onPaste`. The pasted character count is tracked separately in `charactersPasted` and `pasteCount`, and explicitly excluded from mechanical `charactersEntered`.
- **Keyboard Shortcuts**:
  - `Ctrl + Enter` / `Cmd + Enter`: Submit essay.
  - `Ctrl + Shift + F` / `Cmd + Shift + F`: Toggle Focus Mode.
