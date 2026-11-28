# Matchmaking Security & Abuse Protection

## 1. Concurrency Protections

An authenticated user is restricted to a single concurrent competitive activity:
- Cannot join the matchmaking queue while occupying an active room or race.
- Entering matchmaking cancels any previous pending queue searches.
- Accepting a match offer locks the player's socket into the match, preventing double-joins.

## 2. Blocking & Safety Validation

During candidate pairing:
- Database query `isBlocked(A, B)` and `isBlocked(B, A)` checks every pair within candidate groups.
- If any blocking relationship exists between candidate drivers, the group is disqualified and separated.
