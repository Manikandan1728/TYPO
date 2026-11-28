# Wordpace Multiplayer Race Persistence & Durability Architecture

Wordpace Phase 6.6 establishes atomic, durable, and verifiable persistence for real-time competitive multiplayer typing races using Prisma ORM and Neon PostgreSQL.

## 1. Authoritative Architecture & Schema

All multiplayer race results, timings, WPM metrics, and placements are computed authoritatively by the backend `RaceManager`. Client-submitted metrics or finish positions are never trusted.

### Database Tables:
1. `MultiplayerRace`:
   - `id`: UUID primary key (race ID generated at launch).
   - `roomId`: Associated lobby/room ID.
   - `raceType`: `PRIVATE_ROOM` | `MATCHMADE`.
   - `passageId`, `passageTitle`, `passageAuthor`, `passageLength`, `passageWordCount`, `passageText`: Authoritative text metadata.
   - `totalParticipants`, `finishedCount`, `durationMs`, `startedAt`, `completedAt`.
   - `persistenceStatus`: `PENDING` | `SAVING` | `SAVED` | `RETRYING` | `FAILED`.
   - `persistenceError`, `retryCount`.

2. `MultiplayerRaceParticipant`:
   - `id`: UUID primary key.
   - `raceId`: Foreign key to `MultiplayerRace(id)` with cascading deletion.
   - `userId`: Foreign key to `User(id)` with cascading deletion.
   - `username`, `displayName`, `avatar`, `vehicleId`, `rank`, `finishTimeMs`.
   - `grossWpm`, `correctWpm`, `netWpm`, `accuracy`.
   - `totalInputs`, `correctInputs`, `incorrectInputs`, `corrections`.
   - `isDNF`, `disqualifiedReason`.
   - `integrityStatus`: `SERVER_VALIDATED` | `UNVERIFIED_CLIENT` | `FLAGGED` | `INVALIDATED`.
   - `cheatFlags`: Structured JSON audit flags.

3. `PersonalRecord`:
   - High scores in `multiplayer:short`, `multiplayer:medium`, and `multiplayer:long` categories are updated in the same atomic transaction if `integrityStatus === 'SERVER_VALIDATED'` and `isDNF === false`.

## 2. Idempotency & Concurrency

- Unique composite index `@@unique([raceId, userId])` guarantees that no participant can have duplicated placement records for the same race.
- `RacePersistenceService` checks `findUnique({ where: { id: raceId } })` before performing insert mutations, ensuring retries and duplicate events return the already persisted record cleanly.
- If Neon network drops or connection pool stalls occur, `RacePersistenceService` executes bounded exponential backoff (up to 3 retries with jitter). If all retries fail, status transitions gracefully to `FAILED` with diagnostic logs.
