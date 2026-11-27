# Preparation for Phase 6: Real-Time Multiplayer Racing

## 1. Decoupled Boundary
Phase 5 establishes all prerequisites for multiplayer racing without introducing premature WebSocket logic into the current codebase:
- **Authenticated Identity:** Socket.IO handshake in Phase 6 will consume the verified `wordpace_session` cookie directly.
- **Persistent Profiles:** Racers in multiplayer lobbies will display their verified usernames, display names, and assigned car liveries.
- **Race Results Schema:** The `RaceResult` model already includes `raceType`, `difficulty`, `finishPosition`, and `verificationStatus` fields.

---

## 2. Planned Architecture for Phase 6
- **Server:** Node.js / Express with `@socket.io/redis-adapter` for scalable room synchronization.
- **Room Lifecycle:** Private rooms with 6-character room codes (`#WP-XXXX`), participant ready states, and synchronized 3-2-1 countdowns.
- **Authoritative Progress:** Server receives periodic keystroke validation hashes, preventing client-side progress spoofing.
- **Zero 3D Interference:** The Phase 4 Three.js renderer (`RaceRenderer3D.tsx`) will simply ingest multiplayer `RaceStateSnapshot` snapshots through the existing `renderSnapshot` contract.
