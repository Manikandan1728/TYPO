# AI Provider Setup & Local Configuration

Wordpace supports two distinct evaluation modes:
1. **Quick Analysis**: Runs client-side using deterministic NLP heuristics. Completely offline, zero latency, zero external data transmission.
2. **Deep AI Analysis**: Runs server-side connecting to Google's official Gemini API (`@google/genai`) for semantic understanding, contextual grammar corrections, grounded evidence annotations, and rubric-weighted scoring.

---

## 1. Local Environment Setup

To configure Deep AI Analysis locally, configure `server/.env`:

```bash
cd server
cp .env.example .env
```

Edit `server/.env` with your preferred settings:

```ini
# Server network configuration
PORT=3001
HOST=127.0.0.1
NODE_ENV=development
FRONTEND_ORIGIN=http://localhost:5173

# AI Provider Configuration
# Supported providers: 'gemini' (live API) or 'mock' (for tests/demo)
AI_PROVIDER=gemini

# Official Google Gemini Model:
# Options: gemini-2.5-flash (recommended), gemini-2.5-pro, gemini-1.5-pro, gemini-1.5-flash
AI_MODEL=gemini-2.5-flash

# Your Google AI Studio API Key
# NEVER commit your key to Git or expose it to client code
GEMINI_API_KEY=your_actual_gemini_api_key_here

# Rate limits
RATE_LIMIT_MAX_REQUESTS=60
RATE_LIMIT_WINDOW_MS=60000
```

---

## 2. Running Frontend and Backend Together

Run the complete stack with a single command from the project root:

```bash
npm run dev:all
```

Alternatively, run them in separate terminals:
- **Backend**: `npm run server` (starts on `http://127.0.0.1:3001`)
- **Frontend**: `npm run dev` (starts on `http://localhost:5173` with Vite proxy forwarding `/api` to the backend)

---

## 3. When No API Key Is Configured

If no `GEMINI_API_KEY` is provided:
- **Quick Analysis** remains fully functional offline with zero setup required.
- In the Writing Studio report, clicking **Deep AI Analysis** will clearly report that the backend is unconfigured and instruct you to set `GEMINI_API_KEY` in `server/.env`.
- Wordpace **never fabricates AI results** or silently replaces missing AI evaluations with fake scores.
