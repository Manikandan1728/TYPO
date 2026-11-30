# TYPO

**Write. Type. Compete.**

TYPO is a unified, high-performance web platform that pairs an intelligent essay writing studio and AI-evaluated sprint arena with a competitive typing engine and real-time 3D motorsport racing.

---

## 1. Feature Highlights

### Intelligent Writing Studio (`/writing`)
- **Distraction-Free Editor:** Minimalist, typography-first markdown workspace with zen focus mode and live word, character, and pacing analytics.
- **Curated Prompt Library:** Over 100 curated essay prompts spanning narrative, argumentative, technical, and analytical disciplines.
- **Deterministic & Real AI Evaluation:** Dual-mode evaluation pipeline supporting instant client-side NLP evaluation across 7 dimensions (readability, lexical diversity, coherence, grammar) or deep LLM assessment powered by Google Gemini.

### AI Writing Arena (`/writing/arena`)
- **Timed Composition Sprints:** Real-time essay sprints under deadline pressure with server-synchronized timers.
- **AI Prompt Synthesis:** Dynamic topic generation across 11 academic and professional categories (including IELTS Academic, TOEFL iBT, and GRE Issue Task simulations).
- **8-Dimension Rubric Scoring:** Authoritative evaluation calibrated strictly across 8 weighted dimensions (Topic Relevance, Grammar, Coherence, Vocabulary, Depth of Argument, Task Achievement, Sentence Variety, and Mechanics).
- **Manual Typing Integrity:** Editor-level protection against external pasting, drag-and-drop, and automated clipboard injection to guarantee authentic typing evaluations without penalizing natural composition.

### Competitive Typing Arena (`/typing`)
- **High-Precision Typing Engine:** Zero-latency keystroke tracking computing authoritative Gross WPM, Net WPM, raw accuracy, error bursts, and consistency indices.
- **Passage Repository:** 105 curated passages categorized across literature, coding, science, philosophy, and history.
- **Diagnostic Error Heatmap:** Visual QWERTY keyboard heatmap highlighting mechanical bottlenecks, finger fatigue, and character confusion patterns.
- **Motorsport Visualizer & 3D WebGL Grand Prix:** Procedurally synthesized WebGL racing scene powered by Three.js and React Three Fiber, featuring dynamic GT vehicles, atmospheric floodlighting, procedural exhaust backfires, tire smoke, and custom Web Audio engine acoustics.

### Real-Time Multiplayer Racing (`/multiplayer`)
- **Authoritative Paddock Lobbies:** Low-latency Socket.IO room management with collision-free 6-character room codes, host migration, and real-time readiness synchronization.
- **Synchronized Race Loop:** Server-authoritative 3-second countdown, monotonic keystroke packet sequencing, 10 Hz snapshot broadcasts, and anti-cheat validation.
- **Hermite Interpolation Engine:** Client-side interpolation buffer providing smooth visual prediction across variable latency connections.
- **Paddock Lifecycle Protection:** Clean room lifecycle guarantees: host departures gracefully close paddocks with clear notifications, non-host leaves seamlessly update rosters, and disconnect grace timers protect against brief network drops.

### Showroom & Vehicle Customization (`/garage`)
- **Interactive 3D Showroom:** 360-degree OrbitControls camera with cinematic framing presets, realistic metallic paint finishes, tinted glass, and custom wheel rim geometries.
- **Aerodynamic Fleet:** 6 procedural vehicle designs (STRIKE, APEX, DRIFT, PHANTOM, VORTEX, TITAN).
- **Progression Economy:** Non-monetized credit rewards, driver levels, and unlocking cosmetics earned purely through typing speed and essay composition.

### Authenticated Leaderboards & Analytics (`/leaderboards`, `/analytics`)
- **Zero-Sum Elo Rating System:** Mathematical skill ratings with provisional and established tiers (Bronze through Apex).
- **Authenticated Leaderboards:** Real-time global rankings for Global Elo, Top Speed, and Total Victories, guarded against unranked or fabricated accounts.
- **Performance Lab:** Deep analytical breakdown of typing cadence, character accuracy, speed trajectories, and historical session logs.

---

## 2. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend Framework** | React 19, TypeScript (strict), Vite 8 |
| **Routing & State** | React Router 7, Zustand 5 |
| **Styling & UI** | Tailwind CSS 3 with custom semantic tokens, Lucide React icons |
| **3D Graphics & Audio** | Three.js, React Three Fiber, @react-three/drei, Web Audio API |
| **Backend Runtime** | Node.js (v20+ LTS), Express 4, TypeScript |
| **Real-Time WebSockets** | Socket.IO 4 |
| **Database & ORM** | Neon Serverless PostgreSQL, Prisma ORM 5 |
| **Authentication** | Google OAuth 2.0 / OpenID Connect (`google-auth-library`), Argon2id password hashing, Cryptographic HttpOnly session cookies |
| **AI Evaluation** | Official Google GenAI SDK (`@google/genai`, `gemini-2.5-flash`), custom fail-safe prompt generator |
| **Quality & Testing** | Vitest, React Testing Library, Supertest, Playwright, Oxlint |

---

## 3. Architecture & Project Layout

```
typo/
├── src/                               # Frontend Single-Page Application
│   ├── components/                    # Shared layout & reusable UI components
│   │   ├── layout/                    # Header, Footer, RootLayout
│   │   └── ui/                        # Button, Modal, Card, Input primitives
│   ├── features/                      # Domain feature modules
│   │   ├── analytics/                 # Performance Lab & Elo rating graphs
│   │   ├── auth/                      # Login, Register, Google OAuth, session hooks
│   │   ├── garage/                    # 3D showroom canvas, car customization
│   │   ├── leaderboards/              # Authenticated competitive rankings
│   │   ├── multiplayer/               # Socket.IO client, paddock lobby, multiplayer canvas
│   │   ├── racing3d/                  # Three.js car models, race track, audio synthesizers
│   │   ├── typing/                    # Typing engine, passage runner, error heatmap
│   │   └── writing/                   # Writing Studio & AI Writing Arena
│   ├── pages/                         # Route-level page components
│   ├── styles/                        # Design tokens (midnight, surface, lime) & Tailwind CSS
│   ├── test/                          # Frontend test setup and test suites
│   ├── router.tsx                     # React Router 7 route declarations
│   ├── App.tsx                        # Root application shell & Error Boundary
│   └── main.tsx                       # Frontend entry point
├── server/                            # Persistent Node.js Backend Service
│   ├── Dockerfile                     # Multi-stage production Docker build
│   ├── prisma/                        # Database schema & migrations
│   │   ├── schema.prisma              # Relational PostgreSQL schema
│   │   └── migrations/                # Versioned SQL migration files
│   ├── src/                           # Backend server source code
│   │   ├── config/                    # Environment validation (Zod) & database config
│   │   ├── middleware/                # Auth guards, CSRF defense, rate limiting, error handlers
│   │   ├── modules/                   # Domain services & controllers
│   │   │   ├── ai/                    # Gemini LLM integration & rubric evaluators
│   │   │   ├── auth/                  # Password & Google OAuth handlers
│   │   │   ├── competitive/           # Elo calculations & leaderboard queries
│   │   │   ├── garage/                # Vehicle customizations & inventory
│   │   │   ├── multiplayer/           # Socket.IO paddock & race authority engines
│   │   │   ├── topics/                # Dynamic topic synthesis with fail-safe fallbacks
│   │   │   ├── typing/                # Anti-cheat verification & typing result ingestion
│   │   │   └── writing/               # Writing session persistence & NLP evaluation
│   │   ├── services/                  # Database store adapters (Prisma & In-Memory)
│   │   ├── utils/                     # Structured JSON logger with secret redaction
│   │   ├── app.ts                     # Express application definition
│   │   └── index.ts                   # Server bootstrap & WebSocket initialization
│   └── tests/                         # Backend integration & unit tests
├── scripts/                           # Essential development & audit scripts
│   ├── dev-all.js                     # Unified dual-server launcher
│   ├── verify-browser.js              # Playwright browser automation suite
│   ├── verify-audit.mjs               # Release verification & health check runner
│   └── lib/operationLedger.js         # Test fixture tracking helper
├── Dockerfile                         # Production multi-stage Docker build
├── docker-compose.yml                 # Local PostgreSQL development container
└── package.json                       # Root workspace scripts & dependencies
```

---

## 4. Getting Started

### Prerequisites
- Node.js v20.x or v22.x LTS
- npm v10+
- (Optional) Docker for running local PostgreSQL

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/typo.git
   cd typo
   ```

2. **Install frontend dependencies:**
   ```bash
   npm install
   ```

3. **Install backend dependencies:**
   ```bash
   cd server
   npm install
   cd ..
   ```

### Environment Configuration

1. **Frontend Environment:**
   Create `.env` in the root directory:
   ```env
   VITE_API_URL=http://localhost:3000
   VITE_WS_URL=http://localhost:3000
   ```

2. **Backend Environment:**
   Create `server/.env`:
   ```env
   # Server Configuration
   PORT=3000
   NODE_ENV=development
   CLIENT_URL=http://localhost:5173
   ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174

   # Session & Security Secrets (Generate using: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
   SESSION_SECRET=replace_with_64_character_hex_random_secret_for_signing_sessions
   CSRF_SECRET=replace_with_64_character_hex_random_secret_for_csrf_protection

   # Database (Neon Serverless PostgreSQL or local PostgreSQL)
   DATABASE_URL="postgresql://user:password@ep-example-pooler.us-east-2.aws.neon.tech/typo?sslmode=require"
   DIRECT_URL="postgresql://user:password@ep-example.us-east-2.aws.neon.tech/typo?sslmode=require"

   # AI Evaluation & Topic Generation (Google Gemini)
   AI_PROVIDER=gemini
   AI_MODEL=gemini-2.5-flash
   GEMINI_API_KEY=AIzaSyYourGeminiApiKeyHere

   # Google OAuth 2.0 Credentials (Optional for local guest use; required for Google Sign-In)
   GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=GOCSPX-your-google-client-secret
   GOOGLE_REDIRECT_URI=http://localhost:5173/auth/google/callback
   ```

### Database Setup & Migrations

To apply database migrations to your PostgreSQL instance:

```bash
cd server
npx prisma migrate deploy
npx prisma generate
cd ..
```

*For local offline development without PostgreSQL, the server supports `ALLOW_IN_MEMORY_DB=true` in `development` mode.*

### Running in Development

Start both frontend and backend concurrently:
```bash
npm run dev:all
```

Or start services independently:
```bash
# Terminal 1 — Frontend (Vite on http://localhost:5173)
npm run dev

# Terminal 2 — Backend (Express + WebSockets on http://localhost:3000)
npm run server
```

---

## 5. Testing & Quality Gates

TYPO maintains zero-compromise quality gates across TypeScript types, linting, and automated tests.

```bash
# Run all frontend tests (220 tests across all UI modules)
npm test

# Run backend integration tests against database (146 tests)
npm run test:server

# Run combined test suite
npm run test:all

# Type-check frontend and backend
npm run typecheck
cd server && npm run typecheck && cd ..

# Code linting
npm run lint

# Production build verification
npm run build
cd server && npm run build && cd ..

# End-to-end browser audit suite (Playwright)
npm run audit:e2e
```

---

## 6. Security & Operational Hardening

- **Cryptographic Authentication:** Passwords hashed with Argon2id ($15+$ character minimum). Session tokens are 256-bit cryptographically secure values delivered exclusively through `HttpOnly`, `SameSite=Lax`, `Secure` cookies.
- **CSRF Defense:** State-changing endpoints require explicit `Origin` and `Referer` validation matching trusted domains.
- **Cache-Control Isolation:** Sensitive user routes enforce `Cache-Control: private, no-store, must-revalidate` to prevent CDN and browser profile leakage.
- **Strict Anti-Cheat Plausibility:** Keystroke streams exceeding 350 WPM, invalid durations, or out-of-order sequence frames are rejected by the server authority before reaching competitive leaderboards.
- **Structured JSON Logging:** Production logs are emitted as single-line JSON with automatic secret redaction covering tokens, passwords, cookies, and private user drafts.
- **Database Resilience:** Interactive Prisma transactions configure explicit timeout barriers (`maxWait: 10000ms`, `timeout: 20000ms`) with idempotent compound constraints to prevent deadlocks and double-credit awards.

---

## 7. Production Deployment Runbook

### Docker Deployment

TYPO includes a multi-stage production Dockerfile:

```bash
# Build the server container
docker build -f server/Dockerfile -t typo-server:latest .

# Run the container
docker run -p 3001:3001 --env-file server/.env typo-server:latest
```

### Health Check Probes
- **Liveness Probe:** `GET /api/v1/health/live` returns HTTP 200 when Node.js event loop is running.
- **Readiness Probe:** `GET /api/v1/health/ready` executes a live ping against PostgreSQL (`SELECT 1`) and returns HTTP 200 only when the database is connected.

---

## 8. Asset Licenses & Open-Source Compliance

TYPO is engineered as an original application. All geometries, shaders, audio soundscapes, and visual elements comply with open-source licensing standards and contain zero copyrighted media.

| Component / Package | License | Usage & Attribution |
|---|---|---|
| `three` | MIT | Scenegraph, WebGL renderer, shaders, and camera management |
| `@react-three/fiber` | MIT | Declarative React integration for Three.js render loops |
| `@react-three/drei` | MIT | OrbitControls and WebGL scene utilities |
| `howler` | MIT | Audio playback utilities and audio buffer management |
| `lucide-react` | MIT | UI iconography |
| `Inter`, `JetBrains Mono` | SIL Open Font License 1.1 | Typography fonts loaded via Google Fonts CDN |
| **Procedural 3D Vehicles** | Original / MIT | 100% procedural TypeScript geometries using Three.js primitives (`BoxGeometry`, `CylinderGeometry`, `ExtrudeGeometry`). Zero external `.obj`/`.gltf` 3D model files. |
| **Procedural Audio Engine** | Original / MIT | 100% procedurally synthesized Web Audio synthesizer (`OscillatorNode`, `GainNode`, `BiquadFilterNode`) generating engine revs, chimes, and exhaust pops with zero external MP3/WAV samples. |

---

## 9. License

This project is licensed under the MIT License. See the root source code for complete terms.
