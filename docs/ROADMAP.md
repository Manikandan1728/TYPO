# Roadmap — Wordpace

## Phase 0 — Foundation ✅

Project scaffolding, design system, routing, landing page, placeholder pages, testing infrastructure.

## Phase 1 — Writing Studio ✅

- Topic generation: 106 curated topics across 10 categories and 3 difficulty levels, custom user topics
- Focused essay editor: typography controls, autosave, focus mode, spellcheck toggle
- Real-time writing metrics engine: Gross WPM, Composition WPM, Active WPM, word target progress, speed trend sparkline
- Robust session state machine and monotonic wall-clock timer
- Local draft autosave and session recovery
- Submission workflow with validation and warnings
- Session performance report with copy/export
- Writing history with search, category filtering, reading modal, and deletion controls
- Future AI evaluation contract definitions (no fake evaluations)

## Phase 2 — AI Feedback ✅

- Explainable rule-based local NLP evaluation engine (`local_nlp`)
- 7 comprehensive evaluation dimensions: Topic Relevance, Task Fulfilment, Grammar & Mechanics, Vocabulary & Lexical Variety, Coherence & Cohesion, Structure & Organization, Argument Quality
- Lexical diversity (Type-Token Ratio), average sentence length, academic vocabulary detection, and reading ease scoring
- Exam-oriented practice band estimation (Band 1.0 – 9.0) with mandatory practice disclaimer
- Resilient evaluation orchestrator with remote API gateway abstraction and automatic fallback
- Evaluated session persistence in history with score badges and read modal breakdown
- Responsive evaluation UI with collapsible criterion cards and actionable recommendations

## Phase 2.1 — Real AI Integration & Evaluation Hardening ✅

- Modular Node.js, Express, and TypeScript backend in `server/` with security middleware (`helmet`, `cors`, rate-limiting, body limits).
- Official Google Gemini API integration using `@google/genai` with structured output schemas.
- Dual evaluation modes: Quick Analysis (local, private, offline) vs Deep AI Analysis (semantic, grounded corrections, server-side).
- Versioned, category-specific scoring rubrics (Argumentative and Narrative/Descriptive) summing strictly to 100%.
- Server-side deterministic weighted score computation preventing model override.
- Strict verbatim evidence excerpt grounding and verified textual annotations in `AnnotatedEssayView`.
- Heuristic engine audited: lexical overlap clarified, unvalidated exam band numbers replaced with practice descriptors, long sentences correctly classified.
- 30-essay synthetic benchmark suite assessing discrimination, prompt-injection defense, and latency.

## Phase 3 — Competitive Typing Arena & Race Engine ✅

- Independent, pure domain typing engine with single-keystroke validation and strict error blocking (`strict_race`)
- 105 curated, verified original passages across 8 genres and 4 length categories
- Deterministic seeded PRNG (Mulberry32) for fair competitive passage distribution
- Standardized Gross WPM, Correct WPM, Net WPM, and Accuracy % metrics
- Rolling 1-second cadence snapshots and coefficient of variation ($CV$) based Consistency %
- Single-player deterministic race simulation engine with 5 computer opponent difficulty tiers (Rookie to Expert)
- Organic human-like bot simulation with sinusoidal speed waves and simulated hesitation mistakes
- Modular 2D motorsport track visualizer with live standings, vehicle badges, and exhaust flames
- Decoupled `RaceRendererAdapter` interface preparing the exact boundary for Phase 4 3D rendering
- Interactive QWERTY keyboard error rate heatmap and targeted drill recommendations
- Local persistence repository for completed sessions, personal bests, and weakness statistics
- Playwright browser test suite with 20 captured screenshots across 1440px, 1280px, 768px, and 390px viewports

## Phase 4 — Immersive 3D Racing & Three.js WebGL ✅

- High-performance real-time 3D WebGL scene built on Three.js and React Three Fiber (R3F)
- Procedural aerodynamic GT racing sports car geometry with realistic PBR materials, carbon splitters, rear wings, headlights, and brake lights
- 4 independently spinning 5-spoke motorsport wheels with rubber tire treads, drilled steel discs, and contrasting brake calipers
- Midnight Grand Prix night-race circuit: 5 sprint lanes ($120\text{ m}$ length), start grid, red/white kerbs, Armco safety barriers, 6 stadium floodlights, and checkered finish line gantry
- Speed-reactive dual-core exhaust flames (blue plasma core + orange plume) tied to instantaneous WPM
- Golden friction spark particles for keystroke combo streaks and tire smoke clouds on launch and typo lockup
- Multi-perspective camera rig: Isometric (tactical default), Chase (third-person follow), Overhead (bird's-eye), and Cinematic (dynamic podium orbit)
- Procedural Web Audio API sound engine: engine rumble, dynamic RPM throttle pitch modulation ($60 \to 280\text{ Hz}$), countdown beeps, typo error cues, and victory fanfare
- Graphics quality presets (`low`, `medium`, `high`, `ultra`, `auto`) with DPR scaling and PCF soft shadow maps
- Graceful WebGL context-loss and unsupported hardware detection with automatic fallback to 2D SVG track visualizer
- 25 Playwright browser screenshots and 134 passing automated tests

## Phase 5 — Authentication, Database & Social Infrastructure ✅

- PostgreSQL relational database architecture with Prisma ORM and Docker Compose environment
- Argon2id password security with 15+ character minimum entropy requirement
- Cryptographically secure 256-bit opaque session tokens with SHA-256 database hashing
- HttpOnly, SameSite=Lax cookie delivery protecting against XSS token exfiltration
- Multi-session management, password reset flows with EmailProvider abstraction, and session revocation
- User profiles with 5 motorsport avatars, bio, and granular privacy controls (Public, Friends Only, Private)
- Personalized authenticated dashboard displaying real writing history, typing records, and friends summary
- Authenticated cloud persistence for writing sessions and structured AI essay evaluations
- Authenticated cloud persistence for typing sessions, single-player race finishes, and lifetime personal bests
- Idempotent, consent-driven guest data migration merging local device sessions without duplicate records
- Social infrastructure: player search, incoming/outgoing friend requests, canonical friendships, and user blocking
- Bundle optimization: Three.js dynamically code-split, reducing Typing Arena base bundle to 97 kB
- 154 passing automated tests across frontend and backend, with 31 Playwright screenshots

## Phase 5.1 — Database Verification & Hardening ✅

- Dual-store repository architecture (`PrismaDatabaseStore` and `InMemoryDatabaseStore`)
- Strict production prohibition against in-memory fallback
- Microservices readiness & liveness probes (`/api/v1/health/live` vs `/api/v1/health/ready`)
- Controlled 503 Service Unavailable error handling
- CSRF defense on state-changing requests, session rotation, account-switching cache isolation (`private, no-store`)
- DevMailSink production lockdown, typing anomaly detection (>350 WPM bounds rejected)
- 168 passing automated tests (133 frontend + 35 backend)

## Phase 5.2 — Neon PostgreSQL Integration ✅

- Seamless cloud migration to Neon Serverless PostgreSQL (`fancy-leaf-35439224`, org: `org-billowing-fire-75158573`)
- Branch-isolated development, testing, and production environments (`br-fragrant-queen-bdk4u3kt`, `br-billowing-credit-bd14q91a`, `br-morning-sound-bd85p5ya`)
- Zero redundant drivers: standard Prisma client using pooled connection string for runtime queries and `directUrl` for migrations
- Live PostgreSQL verification suite (`tests/realPostgresIntegration.test.ts`) validating 11 full cloud persistence operations
- Server restart persistence verification (`tests/serverRestartPersistence.test.ts`) validating persistence across simulated process restarts
- Production build and Playwright browser verification suite (31 screenshots)
- 180 total passing automated tests (133 frontend + 47 backend)

## Phase 6.1 — Real-Time Multiplayer Networking Foundation ✅

- Integrated Socket.IO server directly on top of the Express HTTP server
- Authenticated WebSocket handshake validating HttpOnly opaque session cookie and Argon2id session store
- Zero-database-query ping telemetry and moving-average clock offset estimation
- In-memory `ConnectionManager` indexing connections by socket, user ID, and session ID
- Immediate real-time socket disconnection hooks on logout, individual session revocation, and account deletion
- Shared versioned WebSocket protocol (`v1.0.0`) with Zod payload validation and safe error codes
- Dedicated `/multiplayer` entry and diagnostics interface with honest connection states and measured latency display
- Bounded reconnection behavior with exponential backoff and React Strict Mode connection deduplication
- 10 new backend multiplayer integration tests (unauthenticated rejection, origin defense, multi-user concurrency, rate limiting, session revocation)
- 3 new frontend multiplayer tests
- 193 total passing automated tests (136 frontend + 57 backend)
- Multi-client Playwright verification capturing 5 new screenshots (32–36)

## Phase 6.2 — Multiplayer Rooms & Matchmaking 🔜

- Socket.IO real-time multiplayer race synchronization
- Private race rooms with custom invite codes (`#WP-XXXX`)
- Synchronized countdowns and real-time racer position broadcast
- Server-authoritative keystroke verification and anti-cheat validation
- Reconnection handling and live lobby presence
- Real-time in-lobby chat and podium ceremonies

## Future

- TanStack Query integration
- Performance analytics dashboard
- Mobile-optimised experience
- Accessibility audit (WCAG 2.1 AA)
