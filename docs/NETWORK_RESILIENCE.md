# Wordpace Network Resilience & Input Reconciliation

This document details the real-time networking, input acknowledgement, and disconnection protocols implemented in Phase 6.6.

## 1. Monotonic Sequence Input Acknowledgement

1. **Client Typing**:
   - Every keystroke and backspace receives a strictly monotonic sequence number (`seq`).
   - Inputs are immediately reflected in optimistic client prediction for zero perceivable latency.
   - Operations are appended to `pendingUnackedOps` map and buffered for transmission (debounced at 20ms or max 50ms interval).

2. **Authoritative Server Validation**:
   - The authoritative `RaceManager` validates keystrokes against the canonical text.
   - On processing, the server emits `race:inputAck`:
     ```json
     {
       "raceId": "...",
       "acceptedSeq": 42,
       "validatedCursorIndex": 42,
       "isStrictBlocked": false
     }
     ```
   - Client clears all operations with `sequenceNumber <= acceptedSeq` from `pendingUnackedOps`.
   - On reconnect, any remaining unacknowledged operations can be replayed to reconcile cursor discrepancies.

## 2. 30-Second Disconnect Grace Period & DNF

- If a competitor's socket drops during a live race, `RaceManager.handlePlayerDisconnect(userId)` marks the racer `isConnected: false` without destroying their lap progress or car position.
- A 30,000ms timer starts immediately.
- If the racer reconnects within 30 seconds (`handlePlayerReconnect`), the timer is cancelled and the racer resumes from their current cursor.
- If 30 seconds elapse without reconnection, the player transitions to `isDNF: true` with `disqualifiedReason: 'DISCONNECTED_GRACE_EXPIRED'`.
- If all remaining active racers finish or DNF, the race completes automatically.

## 3. Multi-Tab Racer Lock

- In `RaceManager`, each racer is bound to a single authoritative `playerSockets: Map<string, string>`.
- Any race input batches received from a secondary tab or conflicting socket ID for the same user account are rejected with `SECONDARY_TAB_BLOCKED`.
- This strictly eliminates multi-tab race manipulation and duplicated keystroke streams.
