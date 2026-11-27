# Wordpace — Typing Persistence Architecture

## Overview

The Typing Storage module (`src/features/typing/services/typingRepository.ts`) handles persistence for typing sessions, personal bests, and character weakness statistics.

---

## 1. Storage Keys & Schema

| Key | Purpose | Cap | Structure |
|-----|---------|-----|-----------|
| `wordpace:typing_sessions` | Chronological session results | 100 entries | Array of `TypingSessionResult` objects |
| `wordpace:typing_personal_bests` | Best WPM records per mode | Unbounded | Map of `[mode_configKey] -> PersonalBestRecord` |
| `wordpace:typing_weakness_history` | Cumulative character error statistics | All QWERTY keys | Map of `[char] -> CharacterWeakness` |

---

## 2. Defensive Engineering & Quota Safety

1. **Storage Cap**: Only the most recent 100 sessions are retained in `wordpace:typing_sessions`, preventing unbounded `localStorage` growth.
2. **Defensive Parsing**: All read operations are wrapped in `try/catch` blocks. Corrupted JSON records fail gracefully and return empty arrays/objects rather than crashing the UI.
3. **Quota Protection**: Write operations catch `QuotaExceededError` safely, logging clear diagnostics and returning boolean status flags.
4. **Data Isolation**: Typing data is stored strictly under independent `wordpace:typing_*` keys and never interferes with Writing Studio essays or evaluations (`wordpace:active_draft`, `wordpace:completed_sessions`).
