# Wordpace — Multiplayer Room & Lobby Architecture (Phase 6.2)

## 1. Executive Architecture Summary

Phase 6.2 establishes the private multiplayer room and lobby system for Wordpace. It sits directly on top of the Phase 6.1 authenticated Socket.IO connection foundation, providing authoritative in-memory synchronization of racing lobbies prior to race dispatch.

```mermaid
flowchart TD
    ClientA[Driver A (Host)] -->|WebSocket (Cookie Auth)| SocketServer[Socket.IO Server]
    ClientB[Driver B (Member)] -->|WebSocket (Cookie Auth)| SocketServer
    ClientC[Driver C (Member)] -->|WebSocket (Cookie Auth)| SocketServer

    subgraph Memory [RAM Server State]
        SocketServer --> RoomManager[Authoritative RoomManager Service]
        RoomManager --> RoomStore[In-Memory Rooms Map & Sockets Map]
        RoomManager --> CleanupTimers[30s Disconnect & 2h Idle Timers]
    end

    subgraph Storage [Neon PostgreSQL Dev Branch]
        SocketServer -.->|Async Privacy Check| DatabaseStore[Prisma Database Store]
    end
```

---

## 2. Collision-Resistant 6-Character Room Codes

Room codes are generated using an unambiguous 31-character alphabet:
- Alphabet: `23456789ABCDEFGHJKMNPQRSTUVWXYZ`
- Explicitly excluded characters: `0`, `O`, `1`, `I`, `L` (eliminates player transcription mistakes across screens and chat applications).
- Code space: $31^6 = 887,503,681$ possible unique combinations.
- Case-insensitivity: Player inputs are normalized (`.toUpperCase().trim()`) before matching.

---

## 3. Lobby State Machine

A room transitions deterministically through three lifecycle states:

```mermaid
stateDiagram-v2
    [*] --> waiting: Host creates room
    waiting --> waiting: Members join / leave / toggle vehicle
    waiting --> waiting: Host edits settings (resets readiness)
    waiting --> ready: ALL members toggle ready = true
    ready --> waiting: Any member toggles ready = false OR settings changed
    ready --> waiting: New member joins OR player disconnects
    waiting --> closed: Host leaves (when no other members exist)
    ready --> closed: Host leaves (when no other members exist)
    waiting --> closed: Idle timeout (2 hours)
```

1. **`waiting`**:
   - Room is open to new drivers up to `settings.maxPlayers` (2 to 6).
   - Drivers may customize vehicle livery and toggle ready state.
   - Any configuration update by the host resets all players' ready flags to unready.
2. **`ready`**:
   - All connected members in the room have set `isReady: true`.
   - Signals race orchestrator readiness (precursor for Phase 6.3 countdown).
3. **`closed`**:
   - Room is dismantled, sockets are detached, and resources freed from memory.

---

## 4. Reconnect Grace Period & Host Migration

- **30-Second Reconnect Grace Period**:
  - When a socket connection drops unexpectedly, the driver is marked `isConnected: false` and their ready flag is cleared (`isReady: false`).
  - The driver's slot remains reserved for 30 seconds (`RECONNECT_GRACE_PERIOD_MS = 30000`).
  - If the player reconnects within 30 seconds, their socket ID is updated and their profile is restored to connected status.
  - If 30 seconds elapse without reconnection, the player is permanently evicted and remaining members are notified via updated snapshot.
- **Deterministic Host Migration**:
  - When the room host disconnects or leaves, host privileges transfer to the earliest-joined connected member (`joinedAt`).
  - If no connected members remain in the room, the room is cleanly dissolved.

---

## 5. Security & Verification Summary

- **Social Privacy Enforcement**: Players cannot join a room if the host or any present member has blocked them (or has been blocked by them).
- **Rate-Limiting & Memory Boundedness**: Inactive rooms are reclaimed after 2 hours (`IDLE_ROOM_LIFETIME_MS = 7,200,000`). Disconnect timers are cleanly cancelled on re-entry.
- **Automated Verification**:
  - 8 RoomManager pure domain unit tests.
  - 2 Socket.IO multi-client networking integration tests.
  - 2 PostgreSQL rollback & concurrent friendship tests.
  - 5 Frontend React lobby component tests.
  - 11 Playwright multi-client browser verification screenshots (Screenshots 37–47).
