# Changelog — Wordpace

All notable changes to this project will be documented in this file.

## [0.2.1] — 2026-11-27

### Added & Hardened — Phase 1.1: Verification & Hardening

- **Playwright Browser Tooling & Automated Visual Verification:**
  - Resolved headless Chrome launch using local system channel without requiring an external debugger.
  - Automated full end-to-end user workflow test (`scripts/verify-browser.js`, `npm run test:e2e`).
  - Captured 10 high-resolution screenshots across all key viewports: 1440px (desktop wide), 1280px (standard), 768px (tablet), and 390px (mobile).
- **Custom Session Duration:**
  - Added "Custom" timeframe option in `SessionSetup.tsx` supporting 1 to 180 minutes.
  - Synchronized `durationSeconds` calculation and persistence.
- **Accurate Text Diffing (`calculateTextDiff`):**
  - Replaced naive length delta with common prefix/suffix diffing algorithm in `src/features/writing/utils/textDiff.ts`.
  - Accurately tracks insertions, backspaces, range deletions, and range replacements.
  - Separates pasted content from mechanical typing counts to preserve metrics integrity.
- **Transactional Persistence Safety (`writingRepository.ts`):**
  - Verified completed session persistence before purging active drafts to prevent essay loss on quota failure.
  - Enhanced error handling for browser storage quota limits (`QuotaExceededError`).
- **Route-Level Code Splitting:**
  - Implemented React Router 7 native `lazy` route loaders for `WritingStudioPage` and `TypingArenaPage`.
  - Added accessible `LoadingFallback` spinner.
  - Reduced main landing page bundle size.
- **Accessibility & Reduced Motion:**
  - Added focus auto-capture and `Escape` key close handling to `ConfirmationModal` and `TopicSelector`.
  - Added `@media (prefers-reduced-motion: reduce)` in `src/index.css` to respect vestibular motion preferences.
- **Testing & Quality Gates:**
  - 10 new regression tests added (75 total passing tests across 12 test suites).
  - 0 type errors, 0 Oxlint warnings.

## [0.2.0] — 2026-11-27

### Added — Phase 1: Intelligent Writing Studio

- **Topic System (`src/features/writing/`):**
  - Library of 106 curated, original essay topics spanning 10 categories (General, Argumentative, Analytical, Descriptive, Narrative, Technology, Education, Society & Culture, Environment, Exam-Oriented Practice).
  - 3 difficulty tiers (Beginner, Intermediate, Advanced) with suggested word targets (150, 300, 500) and durations.
  - `LocalTopicProvider` with random selection, category and difficulty filtering, full-text search, recent topic exclusion to prevent immediate repetition, and user-defined custom topic creation.
- **Writing Editor (`EssayEditor.tsx`):**
  - Distraction-free composition editor with multiline entry and natural paragraph spacing.
  - Real-time word, character, and paragraph counters.
  - Three font size settings (`sm`, `base`, `lg`).
  - Native browser spellcheck toggle.
  - Focus Mode (`Ctrl+Shift+F`) hiding all distractions and navigation.
  - Keyboard shortcuts (`Ctrl+Enter` to submit, `Ctrl+Shift+F` for focus mode).
- **Session Lifecycle & State Machine (`sessionEngine.ts`):**
  - Deterministic state machine supporting `idle`, `configured`, `ready`, `running`, `paused`, `time_expired`, `submitted`, `abandoned`.
  - Guard transitions against duplicate submissions, invalid operations, and unpaused strict exam sessions.
  - Empty essay submission rejection and brief essay (< 20 words) confirmation warning.
- **High-Precision Monotonic Timer (`timerEngine.ts`):**
  - Wall-clock timestamp tracking resilient against background tab throttling and system sleep.
  - Accurate distinction between active writing time and idle reflection time using a 5-second inactivity threshold.
  - Strict mode toggle disabling timer pauses for official exam simulation.
- **Real-Time Metrics Engine (`metricsEngine.ts`):**
  - Mathematical formalization of Gross Typing WPM, Composition WPM, and Active Composition WPM.
  - Separate tracking for pasted text to prevent inflating typing fluency metrics.
  - Real-time speed trend sparkline chart sampled every 5 seconds without render overhead.
- **Local Persistence & Recovery Layer (`writingRepository.ts`, `useDraftAutosave.ts`):**
  - Versioned local storage (`_v1`) repository pattern.
  - Debounced autosave (1.2s) with unsaved indicator and beforeunload synchronization.
  - Automatic draft restoration on page reload.
  - Corrupted data protection and safe error handling.
- **Session Performance Report (`SessionReport.tsx`):**
  - Detailed analytics breakdown: word target completion, WPM metrics, active vs idle ratio, edits/deletions, paste count.
  - Full essay preview with copy to clipboard and `.txt` file export.
  - Future AI evaluation section outlining Phase 2 qualitative scoring (no fake scores).
- **Writing History (`WritingHistory.tsx`):**
  - Local session portfolio with keyword search, category filtering, essay reading modal, single-session deletion, and clear-all safety modals.
- **Testing Suite:**
  - 65 automated tests across 10 test files including text statistics, metrics engine, monotonic timer, state machine, repository, 5,000+ word performance benchmark (<15ms), and full React Testing Library integration tests.
- **Documentation:**
  - `docs/WRITING_ENGINE.md`, `docs/METRICS_FORMULAS.md`, `docs/WRITING_STORAGE.md`.

## [0.1.0] — 2026-11-27

### Added

- **Project scaffold:** Vite 8, React 19, TypeScript 7, Tailwind CSS 3.
- **Routing:** React Router 7 with `createBrowserRouter` — `/`, `/writing`, `/arena`, `404`.
- **Design system:** Colour palette (midnight, surface, lime, muted, subtle), typography (Space Grotesk, Inter, JetBrains Mono, Instrument Serif), design tokens in TypeScript, Tailwind configuration.
- **Layout:** `Header` with responsive mobile menu, `Footer`, `RootLayout` shell.
- **Landing page:** Hero section with editorial typography, two-column feature overview, principles strip.
- **Placeholder pages:** Writing Studio (Phase 1) and Typing Arena (Phase 3) with contextual descriptions.
- **404 page:** Branded not-found page.
- **Button component:** `primary`, `secondary`, `ghost` variants with `sm`, `md`, `lg` sizes.
- **Testing infrastructure:** Vitest, React Testing Library, jsdom environment, test setup.
- **Tests:** Routing tests (4), Button component tests (4).
- **Documentation:** README, AGENTS.md, PROJECT_CONTEXT, ARCHITECTURE, DESIGN_SYSTEM, ROADMAP, CHANGELOG.
- **Custom favicon:** Wordpace branded SVG.
