# Neon PostgreSQL Integration & Architecture Guide (Phase 5.2)

## 1. Neon Cloud Project Baseline

Wordpace connects to a dedicated Neon Serverless PostgreSQL project:
- **Project Name:** `TYPO`
- **Project ID:** `fancy-leaf-35439224`
- **Organization ID:** `org-billowing-fire-75158573`
- **Cloud Provider & Region:** AWS `us-east-2` (Ohio)
- **Engine Version:** PostgreSQL 16 (Serverless)

---

## 2. Branch Topology & Isolation Strategy

Neon serverless branching provides instant copy-on-write isolation across development, testing, and production:

| Branch Name | Branch ID | Target Environment | Purpose |
|---|---|---|---|
| `production` | `br-fragrant-queen-bdk4u3kt` | Live Production | Default branch. Untouched during development and testing to ensure zero downtime. |
| `development` | `br-billowing-credit-bd14q91a` | Local & Staging Backend | Checked out active branch for server runtime, feature tests, and local API verification. |
| `test` | `br-morning-sound-bd85p5ya` | Automated CI & Test Runners | Dedicated database branch for automated integration test suites and stress runs. |

### Branch Management Commands
```bash
# List branches in project
neon branches list --org-id org-billowing-fire-75158573

# Switch current workspace branch
neon checkout development

# Inspect connection strings for a branch
neon connection-string development --org-id org-billowing-fire-75158573
neon connection-string development --unpooled --org-id org-billowing-fire-75158573
```

---

## 3. Connection Pooling vs Direct URL Architecture

Prisma interacts with Neon using two distinct connection strings configured via Prisma's `directUrl` feature:

1. **Pooled Connection (`DATABASE_URL`)**:
   - Uses Neon's built-in PgBouncer pooler (`-pooler` subdomain).
   - Port `5432` with `sslmode=require&channel_binding=require`.
   - Used for normal application queries, reading sessions, and serving API requests efficiently under high concurrent load.
2. **Direct Connection (`DIRECT_URL`)**:
   - Connects directly to the PostgreSQL compute instance (without PgBouncer).
   - Required for executing Prisma migrations (`npx prisma migrate dev`, `npx prisma migrate deploy`), table alterations, and schema introspections without transaction locking errors.

### Prisma Configuration (`server/prisma/schema.prisma`)
```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}
```

---

## 4. Zero Redundant Drivers Policy

Wordpace adheres to a lean, standard architecture:
- Wordpace uses standard Prisma ORM (`@prisma/client` and `prisma` CLI).
- No proprietary or redundant database drivers (such as `@neondatabase/serverless` or WebSocket wrappers) are loaded into the Node.js backend.
- Neon Better Auth is **not** used; Wordpace retains its hardened, self-hosted Argon2id + SHA-256 session token infrastructure.

---

## 5. Security & Secret Protection

- Plaintext database connection strings are strictly gitignored via `.gitignore` (`.env`, `.env.local`, `.env.*.local`, `server/.env*`).
- Connection strings never leak into client-side Vite bundles (`VITE_` prefix forbidden for database credentials).
- Health probes `/api/v1/health` and `/api/v1/health/ready` log sanitized metadata (ready status, mode, latency) without exposing hostnames, usernames, or credentials.

---

## 6. Verification & Test Suite Summary

- **Real PostgreSQL Integration (`tests/realPostgresIntegration.test.ts`)**:
  - 11 passing tests executed against live Neon PostgreSQL (measured query latency ~2746ms on initial cold start, 200–350ms warm).
  - Validates Argon2id user registration, uniqueness constraints, session token hashing & revocation, writing session & AI evaluation foreign keys, race result persistence, guest migration idempotency, social infrastructure, cross-user isolation, and cascading account deletion.
- **Server Restart Persistence (`tests/serverRestartPersistence.test.ts`)**:
  - Validates data survival across application restarts (Phase A writes user, essay, and race record; Phase B creates a new repository instance, re-authenticates, and retrieves exact persisted records).
- **Quality Gates**:
  - Frontend Vitest: 133 passing tests (24 suites).
  - Backend Vitest: 47 passing tests (5 suites).
  - Total Passing: **180 automated tests**.
  - TypeScript: 0 errors (`tsc -b --noEmit`).
  - Oxlint: 0 warnings, 0 errors.
  - Production Build: 0 errors.
  - Playwright: 31 browser verification screenshots captured.
