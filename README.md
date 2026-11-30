# TYPO

**Write. Type. Compete.**

TYPO is an AI-powered writing and competitive typing platform combining intelligent essay analysis, typing performance analytics, and competitive 3D racing.

## Getting started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run the production build
npm run build

# Run tests
npm test

# Lint
npm run lint

# Type-check
npm run typecheck
```

## Architecture

- **Frontend:** React 19 · Vite 8 · TypeScript 7 · Tailwind CSS 3
- **Routing:** React Router 7
- **State:** Zustand 5 (when needed)
- **Testing:** Vitest · React Testing Library

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for details.

## Project structure

```
src/
├── components/
│   ├── layout/       # Header, Footer, RootLayout
│   └── ui/           # Reusable primitives (Button, …)
├── pages/            # Route-level components
├── styles/           # Design tokens & global CSS
├── test/             # Test setup and test files
├── router.tsx        # Route definitions
├── App.tsx           # App shell
└── main.tsx          # Entry point
```

## Documentation

| Document | Purpose |
|----------|---------|
| [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md) | Product vision and scope |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Technical architecture |
| [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) | Colour, typography, component guide |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Phase plan |
| [`docs/TYPING_ENGINE.md`](docs/TYPING_ENGINE.md) | Typing engine and passage library |
| [`docs/TYPING_METRICS.md`](docs/TYPING_METRICS.md) | WPM, accuracy, and consistency math |
| [`docs/RACE_ENGINE.md`](docs/RACE_ENGINE.md) | Deterministic race simulation engine |
| [`docs/OPPONENT_SIMULATION.md`](docs/OPPONENT_SIMULATION.md) | Human-like computer opponents |
| [`docs/RENDERER_CONTRACT.md`](docs/RENDERER_CONTRACT.md) | Decoupled renderer adapter contract |
| [`docs/3D_RENDERING.md`](docs/3D_RENDERING.md) | Three.js WebGL 3D rendering engine |
| [`docs/VEHICLE_ASSETS.md`](docs/VEHICLE_ASSETS.md) | Procedural 3D vehicle geometry & liveries |
| [`docs/ASSET_LICENSES.md`](docs/ASSET_LICENSES.md) | Open-source asset licensing & IP audit |
| [`docs/RACE_ENVIRONMENT.md`](docs/RACE_ENVIRONMENT.md) | Midnight Grand Prix circuit & lighting |
| [`docs/PARTICLE_EFFECTS.md`](docs/PARTICLE_EFFECTS.md) | Exhaust flames, sparks & tire smoke shaders |
| [`docs/CAMERA_SYSTEM.md`](docs/CAMERA_SYSTEM.md) | Multi-perspective camera system & rig |
| [`docs/AUDIO_SYSTEM.md`](docs/AUDIO_SYSTEM.md) | Procedural Web Audio engine & synthesizer |
| [`docs/GRAPHICS_SETTINGS.md`](docs/GRAPHICS_SETTINGS.md) | Graphics presets & WebGL fallbacks |
| [`docs/RENDERING_PERFORMANCE.md`](docs/RENDERING_PERFORMANCE.md) | 3D profiling, draw calls & benchmarks |
| [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md) | Prisma PostgreSQL schema & ER diagram |
| [`docs/DATABASE_SETUP.md`](docs/DATABASE_SETUP.md) | Docker Compose & database setup guide |
| [`docs/AUTHENTICATION.md`](docs/AUTHENTICATION.md) | Argon2id auth & session architecture |
| [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md) | Phase 5 REST API endpoints |
| [`docs/GOOGLE_AUTH_SETUP.md`](docs/GOOGLE_AUTH_SETUP.md) | Google OAuth & OpenID Connect setup guide |
| [`docs/AI_PROVIDER_SETUP.md`](docs/AI_PROVIDER_SETUP.md) | Gemini LLM integration & 8-dimension rubric |
| [`docs/PHASE_9_1_COMPLETION_REPORT.md`](docs/PHASE_9_1_COMPLETION_REPORT.md) | Phase 9.1 Google Auth & AI Writing Arena report |
| [`docs/PHASE_9_6_COMPLETION_REPORT.md`](docs/PHASE_9_6_COMPLETION_REPORT.md) | Phase 9.6 Multiplayer room lifecycle & sync report |
| [`docs/SESSION_SECURITY.md`](docs/SESSION_SECURITY.md) | HttpOnly cookie defense-in-depth |
| [`docs/GUEST_MIGRATION.md`](docs/GUEST_MIGRATION.md) | Idempotent guest-to-cloud migration |
| [`docs/CLOUD_PERSISTENCE.md`](docs/CLOUD_PERSISTENCE.md) | Multi-tenant writing & typing persistence |
| [`docs/SOCIAL_SYSTEM.md`](docs/SOCIAL_SYSTEM.md) | Canonical friendship & player discovery |
| [`docs/PRIVACY_AND_RETENTION.md`](docs/PRIVACY_AND_RETENTION.md) | Privacy controls & account deletion |
| [`docs/MULTIPLAYER_PREPARATION.md`](docs/MULTIPLAYER_PREPARATION.md) | Phase 6 multiplayer architecture |
| [`docs/TYPING_STORAGE.md`](docs/TYPING_STORAGE.md) | Typing persistence and quota handling |
| [`docs/CHANGELOG.md`](docs/CHANGELOG.md) | Versioned change log |
| [`docs/WRITING_ENGINE.md`](docs/WRITING_ENGINE.md) | Writing Studio state machine & timer engine |
| [`docs/METRICS_FORMULAS.md`](docs/METRICS_FORMULAS.md) | Formal WPM & text statistical formulas |
| [`docs/WRITING_STORAGE.md`](docs/WRITING_STORAGE.md) | Local persistence & draft recovery |

## License

Private — all rights reserved.
