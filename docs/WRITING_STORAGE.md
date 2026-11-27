# Writing Storage & Local Persistence — Wordpace

This document details the local persistence architecture, storage schema versioning, and crash recovery systems of the Writing Studio.

---

## 1. Storage Architecture

Wordpace implements a repository interface pattern (`IWritingRepository` in `src/features/writing/services/writingRepository.ts`). This isolates persistence from the UI and application state, allowing local storage to be transparently replaced by a PostgreSQL/Prisma backend in Phase 5 without refactoring component code.

```
┌──────────────────────────────────────────────┐
│             IWritingRepository               │
│   (saveDraft, getActiveDraft, clearDraft,    │
│    saveCompletedSession, getHistory, delete) │
└──────────────────────▲───────────────────────┘
                       │
       ┌───────────────┴───────────────┐
       │                               │
┌──────┴────────────────┐   ┌──────────┴───────────┐
│ LocalWritingRepository │   │ FutureApiRepository  │
│(localStorage / IndexedDB)│   │ (Express/Postgres API)│
└───────────────────────┘   └──────────────────────┘
```

---

## 2. Storage Keys & Schema Versioning

All stored entities are version-suffixed to allow non-destructive schema migrations:

| Key | Purpose | Entity Schema |
|---|---|---|
| `wordpace_active_draft_v1` | Autosaved active essay in progress | `WritingDraft` |
| `wordpace_completed_sessions_v1` | Array of submitted sessions | `CompletedSession[]` |
| `wordpace_recent_topics` | LRU tracking to prevent repeated topics | `string[]` |
| `wordpace_custom_topics` | User-created custom topics | `EssayTopic[]` |

---

## 3. Autosave & Crash Recovery Mechanism

1. **Debounced Autosave**: `useDraftAutosave` listens to draft updates and debounces disk writes by 1,200ms.
2. **Tab Unload Flush**: Listens to `window.beforeunload` to synchronously flush any unwritten draft content before the browser closes.
3. **Session Recovery**: Upon page reload or accidental navigation, `useWritingSession` inspects `wordpace_active_draft_v1`. If a draft is present, it restores the topic, configuration, essay text, font size, and timer elapsed state in a paused state.
4. **Data Corruption Safety**: If stored data contains invalid JSON or schema mismatches, `LocalWritingRepository` catches parse errors, logs a warning, and returns `null` or `[]` rather than crashing the application.
5. **Privacy Assurance**: All essays, drafts, and metrics are stored locally on the client machine. No draft data or keystroke information is transmitted to external servers.
