# Real-Time Multiplayer Networking Architecture (Phase 6.1)

## 1. Overview & Core Philosophy

Wordpace Phase 6.1 establishes the foundational WebSocket networking infrastructure to power real-time multiplayer 3D typing races. 

Key principles:
1. **Authoritative Single-Server Process**: A single authoritative Node.js HTTP + Socket.IO server manages connection handshakes, telemetry, and rate limiting.
2. **Reuse of Hardened Authentication**: Multiplayer handshakes reuse the existing HttpOnly opaque session cookie and Argon2id/SHA-256 session store without creating separate JWTs or exposing tokens to JavaScript.
3. **Zero-Database-Query Telemetry**: Latency ping acknowledgements and clock offset synchronization bypass PostgreSQL completely, avoiding database overhead.
4. **Session-Aware Lifecycle & Revocation**: Sockets are tracked per socket, per user, and per session, allowing instantaneous invalidation upon logout, session revocation, or account deletion.

---

## 2. Architecture Diagram

```
┌────────────────────────────────────────────────────────────────────────┐
│                          Web Browser (React 19)                        │
│                                                                        │
│   MultiplayerEntryPage  ◄──► useMultiplayerConnection ◄──► SocketClient │
│   (Diagnostic UI)             (React Hook Lifecycle)       (Service)   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                         WebSocket / HTTP Polling
                         with Credentials (Cookie)
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                  Wordpace Backend Server (Node.js / Express)           │
│                                                                        │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │                     Socket.IO Server Layer                     │   │
│   │                                                                │   │
│   │  [Origin Verification]  ──►  [Cookie Extraction & Parsing]     │   │
│   │                                    │                           │   │
│   │                                    ▼                           │   │
│   │                          [SHA-256 Token Hash]                  │   │
│   │                                    │                           │   │
│   │                                    ▼                           │   │
│   │                           (1 Database Lookup)                  │   │
│   │                                    │                           │   │
│   │  [Attach Auth Context]  ◄──  [Session & Account Active Check]  │   │
│   └────────────────────────────────────┬───────────────────────────┘   │
│                                        │                               │
│                                        ▼                               │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │                     ConnectionManager (RAM)                    │   │
│   │                                                                │   │
│   │  - sockets: Map<socketId, AuthenticatedSocketContext>          │   │
│   │  - userSockets: Map<userId, Set<socketId>>                     │   │
│   │  - sessionSockets: Map<sessionId, Set<socketId>>               │   │
│   │                                                                │   │
│   │  Hooks: disconnectSession(), disconnectUser(), shutdown()      │   │
│   └────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Connection Handshake Protocol

When a browser connects to `/socket.io`:
1. **Origin Verification**: Server checks incoming `Origin` against allowed origins (`localhost:5173`, `localhost:4173`, `127.0.0.1:*`). Disallowed origins receive `INVALID_ORIGIN`.
2. **Cookie Extraction**: Cookie `wordpace_session` is extracted from the handshake headers. Missing cookies immediately fail with typed error `UNAUTHENTICATED`.
3. **Token Hashing & Database Validation**: The token is hashed with SHA-256 and verified against Neon PostgreSQL (`findSessionByTokenHash`).
4. **Account & Expiry Validation**:
   - `expiresAt > NOW()` verified.
   - `user.accountStatus === 'ACTIVE'` verified.
5. **Context Registration**:
   - Registered into `ConnectionManager`.
   - Emits `connection:ready` with user ID, username, and authoritative server timestamp.

---

## 4. Telemetry & Clock Offset Estimation

To support future race countdowns and anti-cheat packet verification:
- Client issues `connection:ping` with high-resolution `clientTime` (`performance.now()` & `Date.now()`).
- Server calculates `serverTime` and returns acknowledgement immediately.
- Client computes round-trip latency:
  $$\text{RTT} = t_{\text{client\_receive}} - t_{\text{client\_send}}$$
  $$\text{Clock Offset} = \left(t_{\text{server}} + \frac{\text{RTT}}{2}\right) - t_{\text{client\_receive}}$$
- Samples are stored in a bounded ring buffer (last 20 samples) and smoothed with a moving average.
- Rate-limited to max 60 pings/minute per connection to prevent abuse.

---

## 5. Session Revocation Integration

The `ConnectionManager` is directly integrated into REST authentication routes:
- `POST /api/v1/auth/logout`: Disconnects sockets linked to the active session.
- `DELETE /api/v1/auth/sessions/:id`: Disconnects only sockets matching the specified session ID. Other devices remain connected.
- `POST /api/v1/auth/change-password` & `reset-password`: Disconnects all existing sessions across all devices (`ALL_SESSIONS_REVOKED`).
- `DELETE /api/v1/auth/account`: Disconnects all user connections immediately (`ACCOUNT_DELETED`).

---

## 6. Horizontal Scaling Extension Points

In Phase 6.1, `ConnectionManager` is an in-memory process-local store. For future multi-server deployments:
- Replace `ConnectionManager` with a Redis Adapter (`@socket.io/redis-adapter`) or Redis Streams pub/sub.
- Invalidation events (`session:revoked`, `user:revoked`) will be broadcast across the cluster to evict sockets across nodes.
