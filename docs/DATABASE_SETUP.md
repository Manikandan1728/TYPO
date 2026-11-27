# Database Setup & Verification Guide (Phase 5.1 Hardened)

## 1. Storage Architecture & Verification Gates

Wordpace implements an explicit dual-repository architecture with strict environment gates:

- **`PrismaDatabaseStore`**: Production-ready repository utilizing Prisma ORM with PostgreSQL. Executes atomic `$transaction` operations, cascade deletions, and index-optimized queries.
- **`InMemoryDatabaseStore`**: Deterministic in-memory repository reserved strictly for unit test isolation and local developer testing when PostgreSQL is temporarily unavailable.

### Environment Safety Policy
| `NODE_ENV` | Policy & Behavior |
|---|---|
| `production` | **Zero Fallback Allowed**: Must provide a valid `DATABASE_URL`. Any attempt to set `ALLOW_IN_MEMORY_DB=true` or `STORAGE_ENGINE=memory` triggers an immediate fatal startup abort. If PostgreSQL connection fails, endpoints return `503 Service Unavailable` (`DB_UNAVAILABLE`). |
| `development` | **Explicit Consent Fallback**: If PostgreSQL is unreachable, the server falls back to in-memory storage **ONLY** if `ALLOW_IN_MEMORY_DB=true` is explicitly configured, outputting prominent warning logs. If unset, requests return controlled `503 Service Unavailable`. |
| `test` | **Deterministic Isolation**: Tests default to `InMemoryDatabaseStore` with `.clear()` per test, or execute against live PostgreSQL when `TEST_WITH_POSTGRES=true`. |

---

## 2. Health & Readiness Probes

Wordpace exposes distinct endpoints to separate container/process lifecycle from database readiness:

- `GET /api/v1/health/live`: Process liveness probe. Returns `HTTP 200` (`status: "alive"`) as long as the Node.js event loop is operational.
- `GET /api/v1/health/ready`: Database readiness probe. Performs a live ping (`SELECT 1` in PostgreSQL or in-memory check). Returns `HTTP 200` when ready, or `HTTP 503` when degraded/disconnected.
- `GET /api/v1/health`: Consolidated status endpoint detailing AI provider capabilities and database connection metrics.

---

## 3. Quick Start with Docker Compose (Recommended)

Wordpace includes a pre-configured `docker-compose.yml` for local PostgreSQL development:

```bash
# Start PostgreSQL container in background
docker compose up -d

# Check container status
docker compose ps
```

The database container runs on `localhost:5432` with credentials:
- **User:** `wordpace`
- **Password:** `wordpace_secret_dev_pass`
- **Database:** `wordpace_dev`
- **Volume:** `wordpace_pgdata` (persistent across restarts)

---

## 4. Setup with Local PostgreSQL (Without Docker)

For environments where Docker is not installed:

1. Install PostgreSQL 16:
   ```bash
   # On macOS via Homebrew:
   brew install postgresql@16 && brew services start postgresql@16

   # On Ubuntu/Debian:
   sudo apt-get install postgresql postgresql-contrib

   # On Windows via Chocolatey:
   choco install postgresql16
   ```

2. Create Database and User:
   ```sql
   CREATE USER wordpace WITH PASSWORD 'wordpace_secret_dev_pass';
   CREATE DATABASE wordpace_dev OWNER wordpace;
   GRANT ALL PRIVILEGES ON DATABASE wordpace_dev TO wordpace;
   ```

---

## 5. Prisma Migrations & Client Generation

From the `server` directory:

```bash
# 1. Generate Prisma Client
npx prisma generate

# 2. Apply migrations to database
npx prisma migrate dev --name init_phase5

# 3. Optional: Seed development database
npm run seed
```

---

## 6. Host Environment Diagnostics & Offline Fallback

If Docker or PostgreSQL is not installed on the host machine:
1. The diagnostic suite (`server/tests/realPostgresIntegration.test.ts`) verifies connectivity and honestly flags degraded status without crashing or faking real database verification.
2. In local development, enable `ALLOW_IN_MEMORY_DB=true` in `server/.env` to develop without a local database daemon.

```

---

## 4. Environment Variables (`server/.env`)

```ini
PORT=3001
NODE_ENV=development
DATABASE_URL=postgresql://wordpace:wordpace_secret_dev_pass@localhost:5432/wordpace_dev?schema=public
SESSION_COOKIE_NAME=wordpace_session
SESSION_SECRET=wordpace_super_secure_session_secret_replace_in_prod_32chars
SESSION_TTL_DAYS=14
COOKIE_SECURE=false
```

---

## 5. Offline & In-Memory Test Store Architecture
When running in environments where PostgreSQL is not actively running (e.g. offline dev, lightweight CI, local test harnesses), Wordpace automatically uses the high-performance relational repository store (`server/src/db/databaseStore.ts`). It executes the identical validation rules, cascade deletion policies, unique constraints, and canonical pairing logic in memory.
