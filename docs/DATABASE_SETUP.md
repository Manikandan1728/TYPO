# Database Setup & Local Development Guide

## 1. Quick Start with Docker Compose (Recommended)

Wordpace includes a pre-configured `docker-compose.yml` for local PostgreSQL development:

```bash
# Start PostgreSQL container in background
docker compose up -d

# Check health
docker compose ps
```

The database container runs on `localhost:5432` with credentials:
- **User:** `wordpace`
- **Password:** `wordpace_secret_dev_pass`
- **Database:** `wordpace_dev`
- **Volume:** `wordpace_pgdata` (persistent across restarts)

---

## 2. Setup with Local PostgreSQL (Without Docker)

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

## 3. Prisma Migrations & Client Generation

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
