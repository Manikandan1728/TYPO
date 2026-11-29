# AGENTS.md — TYPO

This file captures decisions, conventions, and context for any AI agent working on this codebase.

## Project identity

- **Name:** TYPO
- **Tagline:** Write. Type. Compete.
- **Description:** AI-powered writing and competitive typing platform.
- **Two core experiences:** Intelligent Writing Studio and Competitive Typing Arena.
- These are **independent** features that must never be conflated.

## Tech stack

| Layer | Technology |
|-------|-----------|
| Framework | React 19 |
| Build | Vite 8 |
| Language | TypeScript 7 (strict) |
| Styling | Tailwind CSS 3 with design tokens |
| Routing | React Router 7 |
| Client state | Zustand 5 |
| Linting | oxlint |
| Testing | Vitest + React Testing Library |

## Conventions

- Use **named exports** for all components (`export function Foo`, not `export default`).
  - Exception: `App.tsx` uses a default export for Vite's HMR convention.
- File names: **PascalCase** for components/pages, **camelCase** for utilities.
- Design tokens live in `src/styles/tokens.ts`; Tailwind config mirrors them.
- Colours **must** use semantic token names (`midnight`, `surface`, `lime`, `muted`, `subtle`) — never raw hex in component files.
- Font families: `font-display`, `font-body`, `font-mono`, `font-serif`.
- Use `border-subtle` for all structural dividers.
- Pages go in `src/pages/` with the suffix `Page.tsx`.
- Shared layout components go in `src/components/layout/`.
- Generic UI primitives go in `src/components/ui/`.

## Rules

1. **Never combine** free-form essay writing with competitive race completion logic.
2. **No `any`** — use proper types.
3. **No hardcoded secrets or API keys.**
4. **No placeholder buttons** that look functional but do nothing.
5. **Document every architectural decision** in `docs/ARCHITECTURE.md`.
6. **Run quality gates** (build, typecheck, lint, test) before declaring a phase done.
7. **Preserve existing working functionality** when adding new features.

## Current state

- **Phase 0 (Foundation)** is complete: scaffold, routing, design system, landing page, placeholder pages, testing infrastructure.
- **Phase 1 (Writing Studio)** is complete: full writing studio with 106 topics, state machine, monotonic timer, metrics engine, autosave, submission, performance reports, and history.
- **Phase 1.1 (Verification & Hardening)** is complete: storage quota protection, text replacement diffing, custom duration, Playwright browser test suite with 10 screenshots.
- **Phase 2 (Intelligent AI & NLP Essay Evaluation)** is complete: explainable client-side NLP evaluation across 7 dimensions, lexical diversity & readability metrics, exam band estimation, fallback orchestrator, history persistence, and responsive UI.
- **Phase 2.1 (Real AI Integration & Evaluation Hardening)** is complete: Node.js Express backend, official Google Gemini SDK (`@google/genai`), dual evaluation modes (Quick Analysis vs Deep AI), verified excerpt grounding, annotated essay view, prompt-injection defense, 30-essay benchmark suite, and documentation.
- **Phase 3 (Competitive Typing Arena & Race Engine)** is complete: independent typing engine, 105 curated verified passages across 8 genres, Gross/Correct/Net WPM & consistency metrics, deterministic race simulation with 5 bot difficulty tiers (Rookie to Expert), 2D motorsport track visualizer, QWERTY error heatmap, decoupled renderer adapter contract, and Playwright verification with 20 screenshots.
- **Phase 4 (Immersive 3D Racing & Three.js WebGL)** is complete: real-time Three.js/R3F WebGL rendering engine, procedural GT sports car chassis with spinning wheels and brake calipers, Midnight Grand Prix 5-lane circuit with stadium floodlights and grandstands, dual-core exhaust flames, streak sparks, tire smoke, 4 camera perspectives (Isometric, Chase, Overhead, Cinematic), synthesized procedural Web Audio engine, 4 graphics quality presets (Low, Medium, High, Ultra, Auto), graceful 2D SVG fallback, and 25 Playwright screenshots.
- **Phase 5 (Authentication, Database & Social Infrastructure)** is complete: PostgreSQL relational schema in Prisma ORM, Argon2id password security (15+ chars), HttpOnly cryptographic session cookies, user profiles & personalized dashboard, cloud writing and typing persistence, idempotent guest data migration, social community (friends, requests, user blocking), 154 passing automated tests, and bundle size optimization (3D renderer code-split to 97 kB Typing Arena base).
- **Phase 5.1 (Database Verification & Hardening)** is complete: dual-store repository architecture (`PrismaDatabaseStore` and `InMemoryDatabaseStore`), strict production in-memory prohibition, database readiness distinction (`/api/v1/health/live` vs `/api/v1/health/ready`), controlled 503 error handling, CSRF defense on state-changing requests, session rotation, account-switching cache isolation (`private, no-store`), DevMailSink production lockdown, typing anomaly detection (>350 WPM bounds rejected), 168 passing automated tests (133 frontend + 35 backend), and comprehensive security documentation.
- **Phase 5.2 (Neon PostgreSQL Integration)** is complete: full integration with Neon serverless PostgreSQL (`fancy-leaf-35439224`, org: `org-billowing-fire-75158573`), branch-isolated environments (`production`, `development`, `test`), pooled vs direct URL architecture via Prisma `directUrl`, 100% in-memory fallback prohibition in live verification (`STORAGE_ENGINE=postgresql`), 11 real PostgreSQL verification tests passing against live cloud database (2746ms probe latency), server restart persistence verified, 31 Playwright screenshots captured with live backend proxy, 180 total passing automated tests (133 frontend + 47 backend), 0 type errors, 0 lint warnings.
- **Phase 6.1 (Real-Time Multiplayer Networking Foundation)** is complete: Socket.IO server attached to Express HTTP server, authenticated session handshake via HttpOnly cookies, zero-database-query ping telemetry & clock offset synchronization, `ConnectionManager` tracking sockets/users/sessions with real-time revocation hooks on logout/account deletion, versioned shared protocol (`v1.0.0`) with Zod schemas, responsive `/multiplayer` diagnostic UI, 10 backend multiplayer integration tests, 3 frontend Vitest tests, 193 total passing automated tests, 36 Playwright browser screenshots.
- **Phase 6.2 (Private Multiplayer Rooms & Lobby)** is complete: authoritative in-memory `RoomManager` service, 6-character collision-resistant unambiguous room codes (omitting 0, O, 1, I, L), deterministic lifecycle transitions (`waiting`, `ready`, `closed`), dynamic race configuration with automatic readiness reset, vehicle livery selection, 30s disconnect grace period, deterministic host migration (`joinedAt`), privacy blocking enforcement, invitation links (`/multiplayer?join=CODE`), 11 multi-client Playwright screenshots (37–47), 210 passing automated tests (141 frontend + 69 backend), 0 TypeScript errors, 0 Oxlint warnings.
- **Phase 6.3 (Authoritative Multiplayer Race Engine)** is complete: authoritative in-memory `RaceManager` and pure `raceEngine` services, server-selected passages from 105 curated passages, 3-second synchronized countdown with input lock, monotonic sequence input operations with burst rate-limiting, strict error barrier and backspace unblocking, authoritative Gross/Correct/Net WPM metrics, optimistic client prediction with server reconciliation, 10 Hz snapshot broadcasts, multi-lane 2D race visualizer, Grand Prix podium finish results, rematch lobby reset transition, 11 multi-client browser verification screenshots (48–58), 222 total passing automated tests (147 frontend + 75 backend), 0 TypeScript errors, 0 Oxlint warnings.
- **Phase 6.4 (Immersive Real-Time Multiplayer 3D Racing)** is complete: presentation-layer Three.js / React Three Fiber multiplayer racing engine, bounded Hermite snapshot interpolation buffer (`SnapshotInterpolationBuffer`) with 100ms render delay and strict finish-line barrier, multi-vehicle 3D roster with 6 procedural liveries and real-time nameplates, 4-camera rig (Chase, Cockpit/Isometric, Cinematic, Overhead), cosmetic exhaust flames/sparks/smoke, procedural Web Audio synthesizer, 4 graphics quality tiers + Auto mode, instantaneous 2D SVG canvas fallback switch preserving race state, 15 multi-client browser verification screenshots (59–73), 234 total passing automated tests (159 frontend + 75 backend), 0 TypeScript errors, 0 Oxlint warnings.
- **Phase 6.5 (Friend Invitations, Social Presence & Public Matchmaking)** is complete: real-time user presence tracking with privacy and DND preferences, 60s direct race invitation lifecycle with in-app notification toasts, 50-item bounded notification center, casual skill estimation based on median verified correct WPM, progressive skill-widening matchmaking policy (±15 to ±60 WPM), 15s synchronized match acceptance offer workflow, automatic matchmade room creation via authoritative `RoomManager`, multi-client Playwright browser verification with 15 screenshots (74–88), 244 total passing automated tests (164 frontend + 80 backend), 0 TypeScript errors, 0 Oxlint warnings.
- **Phase 6.6 (Network Resilience, Durable Race Persistence & Competitive Integrity)** is complete: full transactional schema with `MultiplayerRace` and `MultiplayerRaceParticipant` in Prisma and Neon PostgreSQL, idempotent writes with unique constraint guarantees, bounded retry backoff (3 attempts with jitter), input acknowledgement protocol (`race:inputAck`) with sequence reconciliation, 30s disconnect grace period with automatic DNF handling, single active-tab socket ownership lock, conservative anti-cheat plausibility bounds (>350 WPM bounds rejected, `SERVER_VALIDATED` classification), authenticated paginated race history API and UI with Grand Prix telemetry detail modal, 14 multi-client Playwright browser screenshots (89–102), 254 total passing automated tests (167 frontend + 87 backend against live Neon PostgreSQL), 0 TypeScript errors, 0 Oxlint warnings.
- **Phase 6.7 (Final Multiplayer Verification, Performance & Release Hardening)** is complete: comprehensive verification and hardening of Wordpace's multiplayer subsystem across Phases 6.1–6.6, resolving report discrepancies, portable test harness with parent watchdog, race authority & input reconciliation, multiple-tab ownership locks, social concurrency, transactional database persistence on Neon PostgreSQL, actual server restart & reconnect grace timing (real 30.01s grace period, 46.44s test run), network impairment testing (Profiles A-D), 10Hz periodic snapshot loop, graphics & server load benchmarks (10, 30, 60 clients with <25ms p95 ack latency and zero unexpected disconnects), bounded memory audit (+10.8MB total across 100 clients), full regression testing (Writing Studio, AI evaluation, Solo Typing, Accounts & Social), and consolidated release documentation.
- **Phase 7 (Garage, Vehicle Customization and Gamification)** is complete: interactive 3D showroom with OrbitControls and 5 camera presets, procedural GT sports car customized models, 6 vehicles (STRIKE to APEX), 8 cosmetic categories with 30+ items, server-authoritative XP and level curve ($100 + 25 \times (L-1)$), non-monetized virtual credit reward economy, 20 achievements, 3 daily practice goals, 2D SVG vector schematic fallback, transactional database persistence on Neon PostgreSQL, competitive fairness verified (0 typing mechanics advantage), 8 Playwright screenshots (103–110), 187 frontend tests + 7 backend PostgreSQL integration tests passing, 0 TypeScript errors, 0 Oxlint warnings.
- **Phase 8 (Performance Lab, Analytics, Competitive Ratings and Leaderboards)** is complete: unified Performance Lab (`/analytics`) across 7 diagnostic tabs, pure multi-racer Elo rating engine with zero-sum mathematical conservation, provisional ($K=40$) and settled ($K=24$) rating trajectories, 7 competitive ranked divisions (Bronze to Apex), transactional Neon PostgreSQL persistence with idempotent race processing (`CompetitiveProfile` and `CompetitiveRatingHistory`), interactive QWERTY weakness heatmap based on `CharacterStatistic` error records, evidence-based practice recommendations engine, unified session history with keystroke rhythm and cadence timeline visualizer, server-paginated competitive leaderboards (`/leaderboards`) for Global Elo, Top Speed, Victories, and Friends, Dashboard division integration, 10 Playwright browser verification screenshots (111–120), 304 passing automated tests (195 frontend + 109 backend), 0 TypeScript errors, 0 Oxlint warnings.
- **Application Rebranding to TYPO** is complete: official application name renamed to TYPO, tagline updated to "Write. Type. Compete.", full UI and metadata rebranded with signature lime accent (`#C6F432`) on midnight dark background (`#0B0B0C`), backward compatibility preserved for session cookies and local storage keys, zero schema/data changes to Neon PostgreSQL.
- **Phase 9 (Production Readiness, Security, Optimization and Deployment Preparation)** is complete: repository secret audit, typed Zod environment validation with hard production barriers, strict CORS/CSRF defense, Cache-Control isolation, session cookie migration with modern TYPO precedence, local storage migration with ghost draft prevention, Three.js chunk isolation (250 kB gzip), application-wide ErrorBoundary, structured JSON logging with automatic secret redaction, operational metrics telemetry endpoint (`/api/v1/metrics`), multi-stage production Dockerfile, GitHub Actions CI workflow with PostgreSQL 16 service, 307 passing automated tests (198 frontend + 109 backend), 0 TypeScript errors, 0 Oxlint warnings, clean production builds, and 6 consolidated Playwright browser verification screenshots.
- **Phase 9.1 (Google Authentication, Live LLM Integration and AI Writing Arena)** is complete: Google OAuth 2.0 / OpenID Connect backend verification (`google-auth-library`), opaque session cookies, safe account linking/unlinking with lockout protection, AI Writing Arena (`/writing/arena`) for original text composition under deadline pressure, live Gemini topic generator across 11 categories, 8-dimension rubric strictly balanced to 100%, pure SVG 8-axis radar chart, composition cadence telemetry with pasted text exclusion, 325 passing automated tests (204 frontend + 121 backend), 0 TypeScript errors, 0 Oxlint warnings, and 7 Playwright verification screenshots.
- **Phase 10 (Deployment)** is next. Do not start Phase 10 until explicitly authorized.
