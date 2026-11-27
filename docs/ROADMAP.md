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

## Phase 5 — Multiplayer & Social

- Node.js / Express backend
- PostgreSQL + Prisma data layer
- Secure authentication
- Socket.IO real-time communication
- Private rooms, invitations, chat, countdowns
- Competitive leaderboards
- Redis for multiplayer session state

## Future

- TanStack Query integration
- Performance analytics dashboard
- Mobile-optimised experience
- Accessibility audit (WCAG 2.1 AA)
