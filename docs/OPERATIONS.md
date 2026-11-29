# Operations & Incident Runbook — TYPO

This runbook outlines operational procedures, health checks, troubleshooting guides, and incident recovery steps for the TYPO application.

---

## 1. Service Health Monitoring

TYPO provides automated diagnostic endpoints:

| Endpoint | Probe Type | Healthy Response | Action if Failing |
|---|---|---|---|
| `GET /api/v1/health/live` | Liveness | `200 { status: "alive" }` | Restart container / Node.js process |
| `GET /api/v1/health/ready` | Readiness | `200 { status: "ready" }` | Inspect Neon PostgreSQL connection pool |
| `GET /api/v1/health` | Diagnostics | `200 { status: "ok", database: {...} }` | Check database latency & AI configuration |
| `GET /api/v1/metrics` | Telemetry | `200 { activeRaces: N, ... }` | Monitor memory, active sockets, and error rates |

---

## 2. Common Incident Procedures

### A. Database Connection Latency or Outage
- **Symptoms:** `/api/v1/health/ready` returns HTTP 503 `DB_UNAVAILABLE`.
- **Diagnosis:**
  1. Check Neon PostgreSQL console status.
  2. Verify compute endpoint is active (serverless databases suspend after idle periods; initial wake-up takes ~2.5s).
  3. Verify connection pooler limit has not been exhausted.
- **Mitigation:**
  - The client displays non-blocking recovery notifications while preserving local writing drafts and typing history in local storage.
  - Backend automatically reconnects upon pooler restoration.

### B. Socket.IO Multiplayer Reconnection Storm
- **Symptoms:** High memory usage or spike in active sockets following a temporary network blip.
- **Behavior:**
  - TYPO enforces a strict 30-second reconnect grace window for active racers.
  - Reconnecting clients re-acquire their single-tab ownership lock.
  - Stale unrecovered participants transition cleanly to DNF (`didNotFinish: true`) at $T = 30\text{s}$, preventing memory leaks.

### C. Gemini AI Rate Limits or API Unavailability
- **Symptoms:** Deep AI evaluations return HTTP 503 or fail with quota exhaustion.
- **Behavior:**
  - TYPO automatically falls back to the client-side/local rule-based NLP engine.
  - Educational guidance remains 100% available offline and private without interrupting the writing studio.
