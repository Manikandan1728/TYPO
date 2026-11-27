# Wordpace

**Master the craft of writing. Command the speed of thought.**

Wordpace is an intelligent platform combining essay writing practice, typing performance analytics, and competitive 3D racing.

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
| [`docs/TYPING_STORAGE.md`](docs/TYPING_STORAGE.md) | Typing persistence and quota handling |
| [`docs/CHANGELOG.md`](docs/CHANGELOG.md) | Versioned change log |
| [`docs/WRITING_ENGINE.md`](docs/WRITING_ENGINE.md) | Writing Studio state machine & timer engine |
| [`docs/METRICS_FORMULAS.md`](docs/METRICS_FORMULAS.md) | Formal WPM & text statistical formulas |
| [`docs/WRITING_STORAGE.md`](docs/WRITING_STORAGE.md) | Local persistence & draft recovery |

## License

Private — all rights reserved.
