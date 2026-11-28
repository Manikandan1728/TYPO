# Wordpace Network Synchronization & Recovery Architecture

## 1. Hybrid Periodic & Event-Driven Snapshot Delivery

Wordpace uses a hybrid authoritative broadcast architecture in `RaceManager` and `socketServer.ts`:

- **Authoritative 10 Hz Periodic Loop (`100ms`)**:
  - Started once per active race via `RaceManager.startPeriodicBroadcast(raceId, onTick, 100)` when the countdown transitions to `racing`.
  - Emits monotonically versioned `race:snapshot` frames even during typing pauses with zero database queries.
  - Strictly bounded to one timer per race (`InternalRace.broadcastTimer`) and cleared deterministically on `completeRace`, `cancelRace`, `resetRoomRace`, and `shutdown`.
- **Reliable Critical Events**:
  - `race:countdown`, `race:started`, `race:inputAck`, `race:error`, `race:playerFinished`, `race:completed`, `race:persistenceStatus`, and disconnect/reconnect `race:snapshot` transitions are emitted immediately as discrete events.
- **Stale Version Protection**:
  - `SnapshotInterpolationBuffer.pushSnapshot` rejects any snapshot with `version <= latest.version` and isolates buffers by `raceId`.

## 2. Client Acknowledgement Recovery (`useMultiplayerRace.ts`)

- Every keystroke/backspace receives a monotonic `sequenceNumber` and is tracked in `pendingUnackedOps`.
- Pending operations are cleared both by explicit `race:inputAck` / batch ack callbacks AND by authoritative `race:snapshot` updates via `me.lastAcknowledgedSeq`.
- If unacknowledged operations remain pending past `1500ms` (e.g. suppressed acks or transient transport loss), a bounded retry timer replays `pendingUnackedOps`; the server's idempotency guard (`op.sequenceNumber <= player.lastAcknowledgedSeq`) prevents duplicate character advancement or metric inflation.

## 3. Network Impairment & Recovery Verification (Phase 6.7 C1.3c)

- **Mechanism**: Isolated user-space TCP Stream Delay Proxy (`net.createServer` -> `net.createConnection`) with ordered FIFO scheduling and deterministic seeded jitter. Genuine OS-level IP/TCP packet loss (`tc netem` / WinDivert) is unsupported without administrator privileges on Windows and is documented as blocked.
- **Verified Stages**: Nominal 10 Hz baseline (`9.34 Hz` during 5s no-input pause), Profile D1 (`200ms ±100ms`), Profile D2 (application-level suppressed-ack & pre-server drop recovery), Profile D3 (temporary transport interruption & 30s grace timer cancellation), Asymmetric fairness comparison, and two-context Playwright browser verification.
- **Finish-Order Policy**: The server stamps `finishTimestamp = Date.now()` on receipt of the final valid character; client timestamps are never trusted.
