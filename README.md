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
| [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md) | Product vision, dual-engine identity, and core scope |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Technical architecture across frontend, backend, and real-time networking |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Production build, Docker multi-stage container, and cloud configuration |
| [`docs/OPERATIONS.md`](docs/OPERATIONS.md) | Operational observability, health probe endpoints, and runbooks |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Security policy, Argon2id encryption, CSRF protection, and rate limiting |
| [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md) | Prisma PostgreSQL relational schema and entity relationships |
| [`docs/DATABASE_SETUP.md`](docs/DATABASE_SETUP.md) | Neon PostgreSQL connection pooling, migrations, and local setup |
| [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md) | Production REST API endpoints and data contracts |
| [`docs/SOCKET_PROTOCOL.md`](docs/SOCKET_PROTOCOL.md) | Real-time Socket.IO multiplayer protocol and packet schemas |
| [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) | Design tokens, color palette, typography, and UI primitive standards |
| [`docs/CHANGELOG.md`](docs/CHANGELOG.md) | Comprehensive versioned release changelog |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Product roadmap, completed phases, and upcoming releases |
| [`docs/AUTHENTICATION.md`](docs/AUTHENTICATION.md) | Password credentials and Google OAuth authentication flows |
| [`docs/GOOGLE_AUTH_SETUP.md`](docs/GOOGLE_AUTH_SETUP.md) | Google Cloud Console OAuth 2.0 configuration guide |
| [`docs/AI_PROVIDER_SETUP.md`](docs/AI_PROVIDER_SETUP.md) | Google Gemini LLM setup and 8-dimension rubric configuration |
| [`docs/AI_EVALUATION.md`](docs/AI_EVALUATION.md) | Essay evaluation pipeline, evaluability heuristics, and exam bands |
| [`docs/WRITING_ENGINE.md`](docs/WRITING_ENGINE.md) | Writing Studio and Arena engine, state machine, and anti-paste protection |
| [`docs/TYPING_ENGINE.md`](docs/TYPING_ENGINE.md) | Typing passage library, typing mechanics, and anti-cheat bounds |
| [`docs/TYPING_METRICS.md`](docs/TYPING_METRICS.md) | Gross, Correct, Net WPM, accuracy, and consistency mathematical formulas |
| [`docs/RACE_ENGINE.md`](docs/RACE_ENGINE.md) | Deterministic race simulation and bot difficulty tiers |
| [`docs/MULTIPLAYER_ARCHITECTURE.md`](docs/MULTIPLAYER_ARCHITECTURE.md) | Authoritative room lifecycle, 10Hz synchronization, and matchmaking |
| [`docs/3D_RENDERING.md`](docs/3D_RENDERING.md) | Three.js WebGL graphics pipeline, PBR materials, and camera system |
| [`docs/VEHICLE_ASSETS.md`](docs/VEHICLE_ASSETS.md) | Procedural 3D vehicle geometry, spoke styles, and paint shaders |
| [`docs/AUDIO_SYSTEM.md`](docs/AUDIO_SYSTEM.md) | Procedural Web Audio synthesizer and motorsport sound engine |
| [`docs/GRAPHICS_SETTINGS.md`](docs/GRAPHICS_SETTINGS.md) | Graphics presets (Low to Ultra) and 2D canvas fallback |
| [`docs/ASSET_LICENSES.md`](docs/ASSET_LICENSES.md) | Open-source asset licensing and third-party attribution |

## License

Private — all rights reserved.
