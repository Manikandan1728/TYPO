# Guest Data Migration & Local-to-Cloud Sync

## 1. Design Principles
Wordpace adheres to a **Local-First, Consent-Driven** philosophy:
1. **Never Force Registration:** Visitors can write essays, get evaluations, practice typing, and race 3D bots without creating an account.
2. **Explicit Consent:** Local guest essays are **never automatically uploaded** without the user's explicit consent.
3. **Zero Data Loss:** Local browser data is preserved in `localStorage` until cloud ingestion is acknowledged.

---

## 2. Idempotent Migration Flow (`GuestMigrationModal.tsx`)

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant LocalStorage
    participant Backend
    participant Database

    User->>Frontend: Register or Log In
    Frontend->>LocalStorage: Check for unmigrated guest sessions
    LocalStorage-->>Frontend: Found 3 essays & 10 races
    Frontend->>User: Displays Guest Migration Modal
    User->>Frontend: Clicks "Migrate to Cloud"
    Frontend->>Backend: POST /api/v1/migration/import (clientImportId, data)
    Backend->>Database: Check if clientImportId exists
    alt Already Imported (Duplicate / Replay)
        Database-->>Backend: Batch already exists
        Backend-->>Frontend: Return idempotentSkip: true (200 OK)
    else First Time Import
        Database->>Database: Transactionally insert sessions, evaluations, records
        Backend-->>Frontend: Return success: true, counts (201 Created)
    end
    Frontend->>LocalStorage: Mark migration dismissed
    Frontend->>User: Displays success confirmation
```

---

## 3. Idempotency Key Architecture
- Each import request generates a deterministic `clientImportId`.
- The backend verifies if `ImportBatch` with `(userId, clientImportId)` has already been completed.
- If replayed, it skips ingestion safely without creating duplicate database records.
