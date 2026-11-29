# Deployment Guide — TYPO

This guide outlines the production topology, hosting requirements, environment variables, database migrations, and operational guidelines for deploying TYPO.

---

## 1. Production Architecture Overview

TYPO is structured as a decoupled full-stack application:

```
┌─────────────────────────────────┐
│     Client (Browser / SPA)      │
│  React 19 + Three.js WebGL      │
└───────────────┬─────────────────┘
                │ HTTPS / WSS
                ▼
┌─────────────────────────────────┐
│      Reverse Proxy / CDN        │
│    (Cloudflare / Nginx / ALB)   │
└───────┬─────────────────┬───────┘
        │                 │
        │ Static Assets   │ /api & /socket.io
        ▼                 ▼
┌──────────────┐   ┌────────────────────────────────┐
│ Static Host  │   │ Persistent Node.js Server      │
│  (Vercel /   │   │ Express + Socket.IO Engine     │
│ S3 / Render) │   │ Docker / ECS / Render / Fly.io │
└──────────────┘   └───────────────┬────────────────┘
                                   │
                                   ▼
                   ┌────────────────────────────────┐
                   │   Neon Serverless PostgreSQL   │
                   │   Prisma ORM + Connection Pool │
                   └────────────────────────────────┘
```

---

## 2. Infrastructure Requirements

### Backend Node.js Service:
- **Runtime:** Node.js v20.x or v22.x LTS (Alpine Linux supported via Docker).
- **Process Model:** Long-running persistent process (WebSockets / Socket.IO require long-lived stateful socket connections; serverless functions are **not** supported for real-time race sessions).
- **Scaling:** Single-instance authoritative server per paddock cluster, or Socket.IO Redis adapter for horizontal scaling (single-instance recommended for initial launch).
- **Resource Footprint:** 512 MB – 1 GB RAM, 1 vCPU minimum.

### Database Service:
- **Engine:** PostgreSQL 15+ (Neon Serverless PostgreSQL recommended).
- **Connection Architecture:**
  - `DATABASE_URL`: Connection string routed through Neon pooled proxy (`-pooler` domain suffix, port 5432 or 6543) with PgBouncer.
  - `DIRECT_URL`: Direct unpooled connection string reserved for schema migrations via Prisma CLI.

---

## 3. Environment Variables Reference

### Backend (`server/.env`):
| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `3001` | Server listening port |
| `HOST` | No | `127.0.0.1` | Bind host (`0.0.0.0` in Docker) |
| `NODE_ENV` | Yes | `production` | Environment mode (`production`, `development`, `test`) |
| `FRONTEND_ORIGIN` | Yes | - | Primary frontend origin (e.g. `https://typo.app`) |
| `ALLOWED_ORIGINS` | No | - | Comma-delimited list of trusted CORS/CSRF origins |
| `DATABASE_URL` | Yes | - | Pooled PostgreSQL connection URI |
| `DIRECT_URL` | Yes | - | Direct PostgreSQL connection URI for migrations |
| `STORAGE_ENGINE` | Yes | `postgresql` | Persistence engine (must be `postgresql` in prod) |
| `ALLOW_IN_MEMORY_DB` | Yes | `false` | Must be `false` in production |
| `COOKIE_SECURE` | Yes | `true` | Enforces `Secure` flag on HttpOnly session cookies |
| `TRUST_PROXY` | No | `1` | Enable reverse-proxy IP headers (Cloudflare, ALB, etc.) |
| `LOG_LEVEL` | No | `info` | Structured log level (`debug`, `info`, `warn`, `error`) |
| `AI_PROVIDER` | No | `gemini` | `gemini` or `mock` fallback |
| `AI_MODEL` | No | `gemini-2.5-flash` | Google Gemini model identifier |
| `GEMINI_API_KEY` | Optional | - | Google Gemini Interaction API Key |

### Frontend (`.env`):
| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Optional | Backend URL if hosted on a separate domain (e.g. `https://api.typo.app`) |

---

## 4. Production Database Migration Runbook

Before booting new server releases, execute schema migrations against the production database:

```bash
# Inside server directory:
cd server

# 1. Inspect pending migrations safely
npx prisma migrate status

# 2. Deploy unapplied migrations non-destructively
npx prisma migrate deploy

# NEVER run 'prisma migrate reset' or 'prisma db push' in production!
```

---

## 5. Docker Deployment

A multi-stage production Dockerfile is located at [`server/Dockerfile`](file:///c:/Users/MANIKANDAN%20V/OneDrive/Desktop/typo/server/Dockerfile).

```bash
# Build production Docker image
docker build -t typo-server:latest -f server/Dockerfile .

# Run production container with non-root security context
docker run -d \
  --name typo-backend \
  -p 3001:3001 \
  --env-file server/.env.production \
  typo-server:latest
```

---

## 6. Health & Monitoring Probes

Configure load balancer and container orchestrator health checks:

- **Liveness Probe:** `GET /api/v1/health/live` (Checks if HTTP process is responsive, returns HTTP 200).
- **Readiness Probe:** `GET /api/v1/health/ready` (Verifies database connectivity, returns HTTP 200 when ready, HTTP 503 when disconnected).
- **Diagnostics Probe:** `GET /api/v1/health` (Detailed status of database latency, uptime, and AI provider status).
- **Operational Metrics:** `GET /api/v1/metrics` (Lightweight in-memory telemetry: request counts, error counts, active sockets/rooms/races, and memory usage).
