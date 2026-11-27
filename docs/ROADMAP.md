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

## Phase 3 — Typing Arena Foundation

- Passage selection and display
- Typing engine with character-level validation
- Speed (WPM), accuracy, and error tracking
- Session results and history

## Phase 4 — 3D Racing

- Three.js / React Three Fiber track environment
- Realistic car models (GLB assets)
- Progress-driven car movement
- Visual effects: rotating wheels, lighting, shadows, exhaust flames, sparks, tyre smoke
- Cinematic camera perspectives
- Cosmetic-only visual boosts

## Phase 5 — Multiplayer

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
