# Architecture — TYPO

## Overview

TYPO is a TypeScript-first web application with a modular full-stack architecture designed for AI-powered essay writing, authoritative typing performance analytics, and real-time multiplayer 3D racing.

## Current architecture (Phase 0)

```
┌──────────────────────────────────────────────┐
│                   Browser                     │
├──────────────────────────────────────────────┤
│  Vite 8 (dev server / bundler)               │
│  ├── React 19                                │
│  ├── React Router 7 (client routing)         │
│  ├── Tailwind CSS 3 (utility styling)        │
│  └── Zustand 5 (client state, when needed)   │
└──────────────────────────────────────────────┘
```

### Directory layout

```
src/
├── components/
│   ├── layout/         RootLayout, Header, Footer
│   └── ui/             Button (and future primitives)
├── features/
│   ├── writing/        Writing Studio feature module
│   │   ├── components/ SessionSetup, EssayEditor, SessionTimer,
│   │   │               WritingMetrics, FocusMode, TopicSelector,
│   │   │               TopicDisplay, SessionReport, WritingHistory,
│   │   │               SpeedTrendChart, ConfirmationModal
│   │   ├── data/       106 curated essay topics (topics.ts)
│   │   ├── engine/     sessionEngine, metricsEngine, timerEngine
│   │   ├── hooks/      useWritingSession, useWritingMetrics, useDraftAutosave
│   │   ├── services/   localTopicProvider, writingRepository
│   │   ├── types/      writing.types.ts, aiEvaluation.types.ts
│   │   ├── utils/      textStatistics.ts
│   │   └── tests/      Unit and integration test suites
│   ├── auth/           Authentication & User Feature Module
│   │   ├── components/ ProtectedRoute, GuestMigrationModal
│   │   ├── context/    AuthContext, authContextDefinition
│   │   ├── hooks/      useAuth
│   │   ├── pages/      LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage
│   │   ├── services/   authApiClient
│   │   └── types/      auth.types.ts
│   ├── typing/         Competitive Typing Arena feature module
│   │   ├── components/ TypingArena, PassageDisplay, ModeSelector,
│   │   │               TypingMetricsHeader, KeyboardHeatmap,
│   │   │               TypingResults, TypingHistoryModal
│   │   ├── data/       105 original verified passages (passages.ts)
│   │   ├── engine/     typingEngine, typingMetrics
│   │   ├── hooks/      useTypingSession
│   │   ├── services/   typingRepository
│   │   └── types/      typing.types.ts
│   └── racing/         Deterministic Racing Simulation feature module
│       ├── adapters/   raceRendererAdapter (decoupling contract)
│       ├── components/ RaceTrackVisualizer (2D motorsport visualizer)
│       ├── engine/     raceEngine, opponentEngine
│       ├── renderer/   Three.js / React Three Fiber 3D WebGL renderer
│       │   ├── audio/      RaceAudioManager (Web Audio synthesis)
│       │   ├── cameras/    RaceCameraRig (multi-perspective camera tracking)
│       │   ├── config/     graphicsConfig (presets, camera modes, storage)
│       │   ├── effects/    ExhaustFlames, SparkParticles, TireSmoke
│       │   ├── environment/TrackCircuit (5-lane asphalt, kerbs, barriers, gantry)
│       │   ├── lighting/   TrackLighting (stadium floodlights, PCF shadows, fog)
│       │   ├── utils/      coordinateMapping, webglDetection
│       │   ├── vehicles/   SportsCarModel, WheelMesh
│       │   ├── RaceCanvas.tsx
│       │   ├── RaceScene.tsx
│       │   ├── RaceRenderer3D.tsx
│       │   └── RaceRendererFallback.tsx
│       └── types/      race.types.ts
├── pages/              Route-level components
│   ├── HomePage.tsx
│   ├── WritingStudioPage.tsx
│   ├── TypingArenaPage.tsx
│   └── NotFoundPage.tsx
├── styles/
│   ├── tokens.ts       Design token constants
│   └── index.css       Tailwind directives & base resets
├── test/               Test setup and baseline test suites
├── router.tsx          Route definitions
├── App.tsx             RouterProvider shell
└── main.tsx            DOM mount
```

### Routing

| Path | Component | Description |
|------|-----------|-------------|
| `/` | `HomePage` | Landing page |
| `/writing` | `WritingStudioPage` | Writing Studio (Phase 1) |
| `/arena` | `TypingArenaPage` | Typing Arena (Phase 3 & 4) |
| `/login` | `LoginPage` | Authentication Sign In (Phase 5) |
| `/register` | `RegisterPage` | Account Registration (Phase 5) |
| `/dashboard` | `DashboardPage` | Personalized User Dashboard (Phase 5) |
| `/friends` | `FriendsPage` | Social Community & Friends (Phase 5) |
| `/settings` | `SettingsPage` | Account & Privacy Settings (Phase 5) |
| `*` | `NotFoundPage` | 404 |

### Design tokens

Defined once in `src/styles/tokens.ts` and mirrored in `tailwind.config.ts`. This ensures Tailwind utilities, component classes, and any runtime code (future 3D materials, canvas rendering) use the same palette and typography.

## Planned architecture

| Phase | Additions |
|-------|-----------|
| 0 | Project scaffold, routing, design tokens, landing page ✅ |
| 1 | Writing Studio: 106 topics, editor, metrics, timer, autosave, reports, history ✅ |
| 1.1 | Hardening: storage quota safety, text diffing, Playwright browser test suite ✅ |
| 2 | Intelligent AI & NLP Essay Evaluation: rule-based local NLP engine, 7 criteria, exam bands, fallback orchestrator, persistence ✅ |
| 3 | Typing Arena: passage display, typing engine, speed/accuracy ✅ |
| 4 | 3D racing: Three.js, R3F, procedural GT cars, Midnight Grand Prix circuit, particle shaders, multi-camera rig, Web Audio engine ✅ |
| 5 | Authentication, Database & Social: PostgreSQL, Prisma, Argon2id, HttpOnly sessions, profiles, dashboard, cloud persistence, friends, guest migration ✅ |
| 5.1 | Database Verification & Hardening: Dual-store architecture, microservice probes, CSRF defense, 503 error handling ✅ |
| 5.2 | Neon PostgreSQL Integration: Neon serverless PostgreSQL, branch isolation, pooled vs direct URL architecture, real cloud persistence verification ✅ |
| 6.1 | Real-Time Multiplayer Networking Foundation: Socket.IO, authenticated handshakes, ping telemetry, clock synchronization, connection management, revocation hooks ✅ |
| 6.2 | Private Multiplayer Rooms & Lobby: Room codes, invitation links, readiness synchronization, vehicle livery selection, host migration, disconnect grace periods ✅ |
| 6.3 | Authoritative Multiplayer Race Engine: Server-controlled lifecycle, 105 curated passages, 3s countdown, strict error barrier, server-derived WPM, reconciliation, 2D visualizer, Grand Prix results, rematch transition ✅ |
| 6.4 | Multiplayer 3D Race Track & Live Vehicle Rendering: Hermite snapshot interpolation, 6 liveries, 4 camera presets, Web Audio, SVG fallback ✅ |
| 6.5 | Social Presence & Matchmaking: Real-time presence, 60s invites, casual skill-based matchmaking, match acceptance ✅ |
| 6.6 | Network Resilience & Competitive Integrity: Durable race persistence, idempotency, input ack protocol, 30s reconnect grace, anti-cheat bounds ✅ |
| 6.7 | Final Multiplayer Verification: High-load stress tests, 10Hz tick verification, memory audits, network impairment tests ✅ |
| 7 | Garage & Gamification: 3D showroom, 6 vehicles, 30+ cosmetics, non-monetized economy, progression curves, achievements ✅ |
| 8 | Performance Lab, Analytics & Leaderboards: 7-tab diagnostic lab, zero-sum multi-car Elo, QWERTY heatmap, drill recommendations, paginated leaderboards ✅ |
| 9 | Production Readiness & Optimization: Secret audits, Zod env validation, CSRF/CORS, three-vendor chunk isolation, error boundary, JSON logging, metrics telemetry, Docker ✅ |
| 9.1 | Google Auth & AI Writing Arena: Google OAuth 2.0 / OpenID Connect, 8-dimension rubric, 8-axis SVG radar chart, typing telemetry, live Gemini topic generator ✅ |
| 9.2 | AI Writing Evaluation Accuracy & Scoring Integrity: Content evaluability pre-checks, Zod schema validation, independent dimension scoring, server-authoritative weighted scores, exam band scale isolation, progression protection ✅ |

## Phase 9.2 AI Writing Evaluation Architecture

```
                    ┌──────────────────────────────────────────────┐
                    │               User Submission                │
                    │         (Essay Text, Topic, Category)        │
                    └──────────────────────┬───────────────────────┘
                                           │
                                           ▼
                    ┌──────────────────────────────────────────────┐
                    │   Deterministic Evaluability Pre-Check       │
                    │       (evaluabilityAssessment.ts)            │
                    ├──────────────────────────────────────────────┤
                    │ • Empty / whitespace check                   │
                    │ • Word count threshold (< 5 words)           │
                    │ • Keyboard mashing / consonant distribution  │
                    │ • Unspaced character block detection         │
                    │ • Repetitive token ratio (< 0.25 unique)     │
                    └──────┬────────────────────────────────┬──────┘
                           │                                │
                 [Non-Evaluable / Short]               [Evaluable]
                           │                                │
                           ▼                                ▼
            ┌─────────────────────────────┐  ┌─────────────────────────────┐
            │ Fast Return (< 2ms, $0)     │  │ Google Gemini 2.5 Flash     │
            │ • evaluationStatus:         │  │ (evaluationPrompts v2.2.0)  │
            │   non_evaluable/insufficient│  ├─────────────────────────────┤
            │ • overallScore: null        │  │ • 0-100 rubric anchors      │
            │ • criteria: []              │  │ • Independent evaluation    │
            │ • No XP / rewards granted   │  │ • Prompt-injection defense │
            │ • Excluded from averages    │  │ • Explicit criterion IDs   │
            └─────────────────────────────┘  └──────────────┬──────────────┘
                                                            │
                                                            ▼
                                             ┌─────────────────────────────┐
                                             │ Strict Zod Validation       │
                                             │ (geminiOutput.schema.ts)    │
                                             ├─────────────────────────────┤
                                             │ • Validates all 8 criteria  │
                                             │ • Identifier normalization  │
                                             │ • No silent default scores  │
                                             └──────────────┬──────────────┘
                                                            │
                                                            ▼
                                             ┌─────────────────────────────┐
                                             │ Server Weighted Calculation │
                                             │ Sum(score * weight / 100)   │
                                             └──────────────┬──────────────┘
                                                            │
                                                            ▼
                                             ┌─────────────────────────────┐
                                             │ Presentation & Isolation    │
                                             ├─────────────────────────────┤
                                             │ • IELTS/TOEFL/GRE: Bands    │
                                             │ • General: Proficiency Tiers│
                                             │ • Telemetry preserved       │
                                             └─────────────────────────────┘
```

## Decisions

| Decision | Rationale |
|----------|-----------|
| Vite 8 + React 19 | Latest stable; fast HMR, modern JSX transform |
| Tailwind CSS 3 (not 4) | Broad ecosystem support, stable plugin API |
| oxlint over ESLint | Scaffolded by Vite; faster, zero-config |
| Vitest for testing | Vite-native, shared config, fast |
| Design tokens in TS | Type-safe, importable in runtime code |
| `createBrowserRouter` | Data-API router for future loaders/actions |
| Named exports | Consistent, refactor-friendly, tree-shakeable |
| Authoritative Private Room Closure | When host departs a private room before race start, the room closes atomically for all members and invalidates room code to prevent orphan lobbies |
| Differentiated Matchmade Migration | Matchmade rooms preserve host migration to maintain queue momentum, whereas private rooms require creator host authority |
| Positional Socket.IO Ack Tolerance | Backend accepts both single-parameter and two-parameter leave room invocations to ensure client promises never hang |
