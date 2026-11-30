# TYPO Leaderboard Data Integrity & Protection — Phase 9.4

This document defines the data architecture, authorization rules, ranking eligibility criteria, and anti-mock policies for the TYPO competitive leaderboard system.

---

## 1. Authentication & Authorization Boundaries

### A. Frontend Access Control
- Route: `/leaderboards` is wrapped in `<ProtectedRoute>` in [`src/router.tsx`](file:///C:/Users/MANIKANDAN%20V/OneDrive/Desktop/typo/src/router.tsx).
- Unauthenticated guest visits immediately redirect to `/login` with `from` location state preserved.
- Navigation links for **Leaderboards** and **Performance Lab** are hidden from guest navigation headers and mobile drawers.
- Verified server session (`isAuthenticated`) is used to prevent navigation flickering or client-side storage spoofing.

### B. Backend Endpoint Protection
- Endpoints under `/api/v1/competitive/leaderboard` enforce `requireAuth` middleware.
- Unauthenticated requests receive HTTP `401 Unauthorized`.
- Cache-Control isolation:
  ```http
  Cache-Control: private, no-cache, no-store, must-revalidate
  Pragma: no-cache
  Expires: 0
  ```
  Prevents shared HTTP proxies or CDNs from caching authenticated leaderboard responses for unauthorized viewers.

---

## 2. Competitive Eligibility Criteria

Only authentic, server-validated multiplayer race results are eligible to impact competitive standings:

1. **Ranked Races Only**: Casual practice and solo bot races are completely excluded.
2. **Minimum Activity Barrier**: Unranked accounts with 0 ranked races are excluded from `getRatingLeaderboard`, `getSpeedLeaderboard`, and `getVictoriesLeaderboard`.
3. **Server-Validated Integrity**: Only race participants with `integrityStatus = 'SERVER_VALIDATED'` and `isDNF = false` qualify for speed records.
4. **Authentic Zero State**: When no eligible racers exist, the system displays the genuine empty state:
   > *"The competition starts here. Complete an eligible ranked race to earn your place on the official leaderboard."*
   Fabricated mock players, fake bots, or synthetic rating values are never substituted.

---

## 3. Database Models & Authoritative Queries

All leaderboard records originate directly from the PostgreSQL database using Prisma ORM:

- `CompetitiveProfile`: Tracks `rating`, `peakRating`, `division`, `rankedRacesCount`, `rankedVictories`, and `winStreak`.
- `MultiplayerRaceParticipant`: Tracks authoritative `correctWpm`, `integrityStatus`, `finishRank`, and `isDNF`.
- `FriendRequest`: Authoritatively resolves mutual accepted friendships (`status = 'ACCEPTED'`) for the Friends League leaderboard.
- `CompetitiveRatingHistory`: Idempotently stores per-race Elo rating deltas ($\Delta \text{Elo}$) ensuring the exact same race cannot be processed twice.
