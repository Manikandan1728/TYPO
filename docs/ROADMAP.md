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

## Phase 2 — AI Feedback

- Grammar, vocabulary, and coherence evaluation
- Topic relevance scoring
- Argument quality and organisation analysis
- Explainable, actionable feedback presentation
- Exam-oriented practice mode (without falsely claiming official scoring)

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
