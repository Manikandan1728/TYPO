# Multiplayer Matchmaking Architecture

## 1. Overview

Phase 6.5 introduces public casual Quick Race matchmaking for Wordpace. The matchmaking service is built entirely around the existing authoritative `RoomManager` and `RaceManager` architecture without duplicating room lifecycle or race simulation engines.

```
       +-------------------------------------------------------------+
       |                  Matchmaking Manager (Memory)               |
       |  - Authoritative in-memory queue: QueueEntry                |
       |  - Evaluates queue every 3 seconds                          |
       |  - Groups 2 to 4 compatible candidates                      |
       +------------------------------+------------------------------+
                                      | Creates 15s MatchOffer
                                      v
       +-------------------------------------------------------------+
       |                    MatchOffer & Acceptance                  |
       |  - Unique offerId broadcast over socket: user:{userId}       |
       |  - Requires all participants to confirm entry               |
       |  - Re-queues non-declining participants on timeout          |
       +------------------------------+------------------------------+
                                      | All Accepted
                                      v
       +-------------------------------------------------------------+
       |                RoomManager.createMatchmadeRoom              |
       |  - Provisions unique 6-character room code                  |
       |  - Assigns designated vehicle liveries                      |
       |  - Sockets automatically join room:{roomId} channel         |
       |  - Seamlessly launches into 3D Grand Prix typing race       |
       +-------------------------------------------------------------+
```

## 2. Ephemeral vs Durable State Boundaries

- **Ephemeral (In-Memory)**:
  - Active matchmaking queues (`QueueEntry`)
  - Active match offers (`MatchOffer`)
  - Real-time online presence states (`UserPresenceInternal`)
  - Transient in-app notifications
- **Durable (Neon PostgreSQL)**:
  - User profiles and accounts
  - Persistent friendships and friend requests
  - Durable user blocking relationships (`BlockedUser`)
  - Historical typing sessions and personal records

Single-process limitation: Queue entries and active offers live in bounded memory within the active server node. Server restarts gracefully reset ephemeral queues without corrupting database records.
