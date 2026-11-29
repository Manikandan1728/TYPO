/**
 * Phase 8 Performance Lab, Analytics, Ratings & Leaderboards Playwright Verification Script
 *
 * Scenarios:
 * 1. Performance Lab Overview (Screenshot 111)
 * 2. Performance Lab Writing Intelligence & Rubric Breakdown (Screenshot 112)
 * 3. Performance Lab Typing Speed Progression & Histogram (Screenshot 113)
 * 4. Interactive QWERTY Keyboard Heatmap & Selected Key Inspector (Screenshot 114)
 * 5. Multiplayer Racing Elo Rating Trajectory (Screenshot 115)
 * 6. Evidence-Based Practice Recommendations (Screenshot 116)
 * 7. Unified Activity Feed & Keystroke Rhythm Cadence Timeline (Screenshot 117)
 * 8. Competitive Global Elo Leaderboard (Screenshot 118)
 * 9. Verified Multiplayer Speed Leaderboard (Screenshot 119)
 * 10. Dashboard Division & Performance Lab Integration (Screenshot 120)
 */

import { chromium } from 'playwright'
import { spawn } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')
const SCREENSHOT_DIR = path.join(ROOT_DIR, 'docs', 'screenshots', 'phase8')

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })
}

const MOCK_USER = {
  id: 'test-apex-user-88',
  email: 'apex@wordpace.io',
}

const MOCK_PROFILE = {
  id: 'prof-88',
  userId: 'test-apex-user-88',
  username: 'ApexRacer',
  displayName: 'Apex Master Racer',
  avatar: 'avatar-cyber-lime',
}

const MOCK_COMP_PROFILE = {
  id: 'comp-88',
  userId: 'test-apex-user-88',
  rating: 1845.5,
  provisionalMatchesRemaining: 0,
  rankedRacesCount: 42,
  rankedVictories: 28,
  rankedPodiums: 38,
  peakRating: 1890.0,
  division: 'APEX',
  winStreak: 6,
  bestWinStreak: 9,
}

const MOCK_OVERVIEW = {
  writing: {
    totalEssays: 14,
    totalWords: 7850,
    totalMinutes: 142.5,
    averageScore: 91.5,
  },
  typing: {
    totalTests: 86,
    avgGrossWpm: 114.2,
    avgCorrectWpm: 108.6,
    avgNetWpm: 105.8,
    avgAccuracy: 97.4,
    topWpm: 136.2,
    avgConsistency: 88.5,
  },
  multiplayer: {
    totalRaces: 42,
    victories: 28,
    podiums: 38,
    winRate: 66.7,
    podiumRate: 90.5,
    avgPlacement: 1.4,
    rating: 1845.5,
    division: 'APEX',
    peakRating: 1890.0,
    winStreak: 6,
  },
}

const MOCK_WRITING = {
  totalEssays: 14,
  totalWords: 7850,
  totalMinutes: 142.5,
  averageScore: 91.5,
  trend: [
    { id: 'w1', date: '2026-11-01T10:00:00Z', topic: 'The Ethics of Machine Agency', wordCount: 480, score: 82, duration: 600 },
    { id: 'w2', date: '2026-11-06T10:00:00Z', topic: 'Architectural Minimalism in Urban Form', wordCount: 520, score: 86, duration: 650 },
    { id: 'w3', date: '2026-11-12T10:00:00Z', topic: 'Epistemology of Distributed Proof Systems', wordCount: 610, score: 89, duration: 720 },
    { id: 'w4', date: '2026-11-18T10:00:00Z', topic: 'Technological Acceleration and Labor', wordCount: 590, score: 92, duration: 680 },
    { id: 'w5', date: '2026-11-24T10:00:00Z', topic: 'Cybernetic Resilience in Distributed Teams', wordCount: 640, score: 95, duration: 710 },
  ],
  criteriaScores: {
    thesis: 9.4,
    argumentation: 9.2,
    vocabulary: 9.6,
    coherence: 9.1,
    grammar: 9.8,
    mechanics: 9.5,
    style: 9.3,
  },
}

const MOCK_TYPING = {
  totalTests: 86,
  averageWpm: 108.6,
  averageAccuracy: 97.4,
  averageConsistency: 88.5,
  peakWpm: 136.2,
  trend: [
    { id: 't1', date: '2026-11-02T10:00:00Z', grossWpm: 98, correctWpm: 92, netWpm: 90, accuracy: 96.2, consistency: 82, duration: 60 },
    { id: 't2', date: '2026-11-08T10:00:00Z', grossWpm: 106, correctWpm: 101, netWpm: 99, accuracy: 96.8, consistency: 84, duration: 60 },
    { id: 't3', date: '2026-11-14T10:00:00Z', grossWpm: 115, correctWpm: 109, netWpm: 106, accuracy: 97.5, consistency: 87, duration: 60 },
    { id: 't4', date: '2026-11-20T10:00:00Z', grossWpm: 122, correctWpm: 116, netWpm: 114, accuracy: 98.1, consistency: 89, duration: 60 },
    { id: 't5', date: '2026-11-26T10:00:00Z', grossWpm: 128, correctWpm: 122, netWpm: 120, accuracy: 98.4, consistency: 91, duration: 60 },
  ],
  wpmDistribution: [
    { bin: '< 40', count: 0 },
    { bin: '40-59', count: 2 },
    { bin: '60-79', count: 8 },
    { bin: '80-99', count: 22 },
    { bin: '100-119', count: 36 },
    { bin: '120+', count: 18 },
  ],
}

const MOCK_MULTIPLAYER = {
  totalRaces: 42,
  victories: 28,
  podiums: 38,
  winRate: 66.7,
  podiumRate: 90.5,
  dnfCount: 0,
  dnfRate: 0,
  averagePlacement: 1.4,
  averageWpm: 112.4,
  ratingProgression: [
    { raceId: 'r1', date: '2026-11-04T10:00:00Z', preRating: 1000, postRating: 1040, ratingDelta: 40, placementRank: 1, opponentsCount: 3 },
    { raceId: 'r2', date: '2026-11-09T10:00:00Z', preRating: 1040, postRating: 1180, ratingDelta: 140, placementRank: 1, opponentsCount: 4 },
    { raceId: 'r3', date: '2026-11-15T10:00:00Z', preRating: 1180, postRating: 1390, ratingDelta: 210, placementRank: 1, opponentsCount: 3 },
    { raceId: 'r4', date: '2026-11-21T10:00:00Z', preRating: 1390, postRating: 1620, ratingDelta: 230, placementRank: 1, opponentsCount: 4 },
    { raceId: 'r5', date: '2026-11-27T10:00:00Z', preRating: 1620, postRating: 1845.5, ratingDelta: 225.5, placementRank: 1, opponentsCount: 3 },
  ],
}

const MOCK_HEATMAP = {
  characters: [
    { character: 'e', attempts: 1840, errors: 18, errorRate: 1.0, corrections: 16, accuracy: 99.0 },
    { character: 't', attempts: 1420, errors: 22, errorRate: 1.5, corrections: 20, accuracy: 98.5 },
    { character: 'a', attempts: 1380, errors: 24, errorRate: 1.7, corrections: 21, accuracy: 98.3 },
    { character: 'o', attempts: 1290, errors: 20, errorRate: 1.6, corrections: 18, accuracy: 98.4 },
    { character: 'i', attempts: 1220, errors: 25, errorRate: 2.0, corrections: 22, accuracy: 98.0 },
    { character: 'n', attempts: 1150, errors: 28, errorRate: 2.4, corrections: 24, accuracy: 97.6 },
    { character: 's', attempts: 1080, errors: 32, errorRate: 3.0, corrections: 28, accuracy: 97.0 },
    { character: 'r', attempts: 1020, errors: 35, errorRate: 3.4, corrections: 30, accuracy: 96.6 },
    { character: 'q', attempts: 140, errors: 24, errorRate: 17.1, corrections: 22, accuracy: 82.9 },
    { character: 'z', attempts: 160, errors: 30, errorRate: 18.8, corrections: 28, accuracy: 81.2 },
    { character: 'x', attempts: 190, errors: 28, errorRate: 14.7, corrections: 25, accuracy: 85.3 },
    { character: 'b', attempts: 380, errors: 42, errorRate: 11.1, corrections: 38, accuracy: 88.9 },
    { character: 'p', attempts: 420, errors: 38, errorRate: 9.0, corrections: 34, accuracy: 91.0 },
  ],
  weakestKeys: ['z', 'q', 'x', 'b', 'p'],
  strongestKeys: ['e', 't', 'o', 'a', 'i'],
  totalKeystrokes: 24860,
  totalErrors: 642,
  overallAccuracy: 97.4,
}

const MOCK_RECOMMENDATIONS = [
  {
    id: 'targeted-key-drill',
    category: 'keys',
    title: 'Targeted Key Accuracy Drill',
    description: 'Keys [Z, Q, X, B, P] show elevated error rates. Focus on deliberate, controlled repetitions without looking down.',
    actionText: 'Practice Key Drills',
    actionRoute: '/arena?keys=z+q+x',
    priority: 'high',
  },
  {
    id: 'essay-lexical-drill',
    category: 'writing',
    title: 'Deep Writing & Analytical Flow',
    description: 'Strengthen your vocabulary, rhetorical coherence, and argumentation with an AI-evaluated prompt in Writing Studio.',
    actionText: 'Enter Writing Studio',
    actionRoute: '/writing',
    priority: 'medium',
  },
  {
    id: 'division-climb',
    category: 'ranked',
    title: 'Apex Division Defense Challenge',
    description: 'You maintain a 66.7% win rate in Apex Division. Compete against top-ranked contenders to defend your #1 position.',
    actionText: 'Race Live Opponents',
    actionRoute: '/multiplayer',
    priority: 'low',
  },
]

const MOCK_HISTORY = [
  { id: 'h1', type: 'multiplayer', title: 'Midnight Grand Prix — Final Leg', completedAt: '2026-11-28T18:42:00Z', duration: 42, metricLabel: 'Rank', metricValue: '#1 Victory', secondaryLabel: 'Speed', secondaryValue: '124 WPM' },
  { id: 'h2', type: 'typing', title: 'Solo Practice — Quotes Mode', completedAt: '2026-11-27T15:20:00Z', duration: 60, metricLabel: 'Net WPM', metricValue: '118 WPM', secondaryLabel: 'Accuracy', secondaryValue: '98.5%' },
  { id: 'h3', type: 'writing', title: 'Cybernetic Resilience in Distributed Teams', completedAt: '2026-11-24T12:15:00Z', duration: 710, metricLabel: 'Score', metricValue: '95/100', secondaryLabel: 'Category', secondaryValue: 'Technology' },
  { id: 'h4', type: 'multiplayer', title: 'Neon Circuit Sprint', completedAt: '2026-11-22T20:10:00Z', duration: 38, metricLabel: 'Rank', metricValue: '#1 Victory', secondaryLabel: 'Speed', secondaryValue: '121 WPM' },
  { id: 'h5', type: 'typing', title: 'Solo Practice — Standard 60s', completedAt: '2026-11-20T09:30:00Z', duration: 60, metricLabel: 'Net WPM', metricValue: '114 WPM', secondaryLabel: 'Accuracy', secondaryValue: '97.8%' },
]

const MOCK_LEADERBOARDS_RATING = [
  { rank: 1, userId: 'u1', username: 'ApexRacer', displayName: 'Apex Master Racer', avatar: 'avatar-cyber-lime', level: 24, rating: 1845.5, division: 'APEX', rankedRacesCount: 42, rankedVictories: 28, rankedPodiums: 38, winRate: 66.7, winStreak: 6 },
  { rank: 2, userId: 'u2', username: 'VelocityQueen', displayName: 'Elena Rostova', avatar: 'avatar-cyber-lime', level: 22, rating: 1782.0, division: 'MASTER', rankedRacesCount: 56, rankedVictories: 32, rankedPodiums: 48, winRate: 57.1, winStreak: 3 },
  { rank: 3, userId: 'u3', username: 'QuantumTyper', displayName: 'Marcus Vance', avatar: 'avatar-cyber-lime', level: 20, rating: 1695.4, division: 'MASTER', rankedRacesCount: 39, rankedVictories: 21, rankedPodiums: 32, winRate: 53.8, winStreak: 0 },
  { rank: 4, userId: 'u4', username: 'NeonDrifter', displayName: 'Sora Takahashi', avatar: 'avatar-cyber-lime', level: 18, rating: 1540.2, division: 'DIAMOND', rankedRacesCount: 35, rankedVictories: 16, rankedPodiums: 26, winRate: 45.7, winStreak: 2 },
  { rank: 5, userId: 'u5', username: 'CipherStroke', displayName: 'Zara Chen', avatar: 'avatar-cyber-lime', level: 17, rating: 1425.8, division: 'DIAMOND', rankedRacesCount: 29, rankedVictories: 12, rankedPodiums: 21, winRate: 41.4, winStreak: 1 },
]

const MOCK_LEADERBOARDS_SPEED = [
  { rank: 1, userId: 'u1', username: 'ApexRacer', displayName: 'Apex Master Racer', avatar: 'avatar-cyber-lime', level: 24, rating: 1845.5, division: 'APEX', rankedRacesCount: 42, rankedVictories: 28, rankedPodiums: 38, winRate: 66.7, topSpeedWpm: 136.2, winStreak: 6 },
  { rank: 2, userId: 'u2', username: 'VelocityQueen', displayName: 'Elena Rostova', avatar: 'avatar-cyber-lime', level: 22, rating: 1782.0, division: 'MASTER', rankedRacesCount: 56, rankedVictories: 32, rankedPodiums: 48, winRate: 57.1, topSpeedWpm: 131.8, winStreak: 3 },
  { rank: 3, userId: 'u3', username: 'QuantumTyper', displayName: 'Marcus Vance', avatar: 'avatar-cyber-lime', level: 20, rating: 1695.4, division: 'MASTER', rankedRacesCount: 39, rankedVictories: 21, rankedPodiums: 32, winRate: 53.8, topSpeedWpm: 127.4, winStreak: 0 },
  { rank: 4, userId: 'u4', username: 'NeonDrifter', displayName: 'Sora Takahashi', avatar: 'avatar-cyber-lime', level: 18, rating: 1540.2, division: 'DIAMOND', rankedRacesCount: 35, rankedVictories: 16, rankedPodiums: 26, winRate: 45.7, topSpeedWpm: 122.9, winStreak: 2 },
]

async function runVerification() {
  console.log('[Phase 8] Starting Vite dev server on port 5174...')

  const viteProc = spawn('npx', ['vite', '--port', '5174', '--bypass-lock'], {
    cwd: ROOT_DIR,
    shell: true,
    stdio: 'inherit',
  })

  let ready = false
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch('http://localhost:5174/')
      if (res.ok || res.status === 200 || res.status === 304) {
        ready = true
        console.log('[Phase 8] Vite dev server is reachable on port 5174.')
        break
      }
    } catch {
      await new Promise((r) => setTimeout(r, 500))
    }
  }

  if (!ready) {
    throw new Error('Vite dev server failed to start on port 5174.')
  }

  console.log('[Phase 8] Launching Chromium browser...')
  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-webgl', '--use-gl=swiftshader'],
  })

  const context = await browser.newContext({
    viewport: { width: 1280, height: 860 },
  })

  // Intercept all API endpoints to provide deterministic Phase 8 state
  await context.route('**/api/v1/**', async (route) => {
    const url = route.request().url()

    if (url.includes('/auth/me')) {
      return route.fulfill({ json: { user: MOCK_USER, profile: MOCK_PROFILE, preferences: {} } })
    }
    if (url.includes('/competitive/profile')) {
      return route.fulfill({ json: { profile: MOCK_COMP_PROFILE } })
    }
    if (url.includes('/competitive/leaderboard?type=speed')) {
      return route.fulfill({ json: { entries: MOCK_LEADERBOARDS_SPEED, total: MOCK_LEADERBOARDS_SPEED.length } })
    }
    if (url.includes('/competitive/leaderboard')) {
      return route.fulfill({ json: { entries: MOCK_LEADERBOARDS_RATING, total: MOCK_LEADERBOARDS_RATING.length } })
    }
    if (url.includes('/analytics/overview')) {
      return route.fulfill({ json: MOCK_OVERVIEW })
    }
    if (url.includes('/analytics/writing')) {
      return route.fulfill({ json: MOCK_WRITING })
    }
    if (url.includes('/analytics/typing')) {
      return route.fulfill({ json: MOCK_TYPING })
    }
    if (url.includes('/analytics/multiplayer')) {
      return route.fulfill({ json: MOCK_MULTIPLAYER })
    }
    if (url.includes('/analytics/keyboard')) {
      return route.fulfill({ json: MOCK_HEATMAP })
    }
    if (url.includes('/analytics/recommendations')) {
      return route.fulfill({ json: { recommendations: MOCK_RECOMMENDATIONS } })
    }
    if (url.includes('/analytics/history')) {
      return route.fulfill({ json: { sessions: MOCK_HISTORY, total: MOCK_HISTORY.length } })
    }
    if (url.includes('/garage/progression')) {
      return route.fulfill({ json: { progression: { level: 24, totalXp: 8650, progressPercent: 65, credits: 1420 } } })
    }
    if (url.includes('/writing/sessions')) {
      return route.fulfill({ json: { sessions: [], total: 14 } })
    }
    if (url.includes('/typing/sessions')) {
      return route.fulfill({ json: { sessions: [], total: 86 } })
    }
    if (url.includes('/typing/records')) {
      return route.fulfill({ json: { records: [{ metricType: 'netWpm', metricValue: 136.2 }] } })
    }
    if (url.includes('/social/friends')) {
      return route.fulfill({ json: { friends: [{ id: 'f1' }, { id: 'f2' }] } })
    }
    if (url.includes('/social/requests/incoming')) {
      return route.fulfill({ json: { requests: [] } })
    }
    if (url.includes('/multiplayer/races')) {
      return route.fulfill({ json: { races: [] } })
    }

    return route.fulfill({ json: {} })
  })

  const page = await context.newPage()

  try {
    // ── 1. Performance Lab Overview (Screenshot 111) ─────────────────
    console.log('[Phase 8] Capturing Screenshot 111: Performance Lab Overview...')
    await page.goto('http://localhost:5174/analytics', { waitUntil: 'networkidle' })
    await page.waitForTimeout(1500)
    const shot111 = path.join(SCREENSHOT_DIR, '111-performance-lab-overview.png')
    await page.screenshot({ path: shot111 })
    console.log('[Phase 8] Saved: 111-performance-lab-overview.png')

    // ── 2. Writing Studio Intelligence Tab (Screenshot 112) ──────────
    console.log('[Phase 8] Capturing Screenshot 112: Writing Intelligence...')
    const writingTab = page.getByRole('button', { name: /Writing Studio/i })
    await writingTab.click()
    await page.waitForTimeout(1000)
    const shot112 = path.join(SCREENSHOT_DIR, '112-performance-lab-writing.png')
    await page.screenshot({ path: shot112 })
    console.log('[Phase 8] Saved: 112-performance-lab-writing.png')

    // ── 3. Typing Speed Progression Tab (Screenshot 113) ────────────
    console.log('[Phase 8] Capturing Screenshot 113: Typing Mechanics...')
    const typingTab = page.getByRole('button', { name: /Typing Mechanics/i })
    await typingTab.click()
    await page.waitForTimeout(1000)
    const shot113 = path.join(SCREENSHOT_DIR, '113-performance-lab-typing.png')
    await page.screenshot({ path: shot113 })
    console.log('[Phase 8] Saved: 113-performance-lab-typing.png')

    // ── 4. Interactive Keyboard Heatmap (Screenshot 114) ────────────
    console.log('[Phase 8] Capturing Screenshot 114: Keyboard Heatmap...')
    const keyboardTab = page.getByRole('button', { name: /Keyboard Heatmap/i })
    await keyboardTab.click()
    await page.waitForTimeout(1000)
    const shot114 = path.join(SCREENSHOT_DIR, '114-performance-lab-keyboard-heatmap.png')
    await page.screenshot({ path: shot114 })
    console.log('[Phase 8] Saved: 114-performance-lab-keyboard-heatmap.png')

    // ── 5. Multiplayer Racing Elo Progression (Screenshot 115) ───────
    console.log('[Phase 8] Capturing Screenshot 115: Multiplayer Racing...')
    const multiplayerTab = page.getByRole('button', { name: /Multiplayer Racing/i })
    await multiplayerTab.click()
    await page.waitForTimeout(1000)
    const shot115 = path.join(SCREENSHOT_DIR, '115-performance-lab-multiplayer.png')
    await page.screenshot({ path: shot115 })
    console.log('[Phase 8] Saved: 115-performance-lab-multiplayer.png')

    // ── 6. Practice Insights Recommendations (Screenshot 116) ────────
    console.log('[Phase 8] Capturing Screenshot 116: Practice Insights...')
    const recsTab = page.getByRole('button', { name: /Practice Insights/i })
    await recsTab.click()
    await page.waitForTimeout(1000)
    const shot116 = path.join(SCREENSHOT_DIR, '116-performance-lab-recommendations.png')
    await page.screenshot({ path: shot116 })
    console.log('[Phase 8] Saved: 116-performance-lab-recommendations.png')

    // ── 7. Session History & Replay Timeline (Screenshot 117) ────────
    console.log('[Phase 8] Capturing Screenshot 117: Session History & Cadence Timeline...')
    const historyTab = page.getByRole('button', { name: /Session History/i })
    await historyTab.click()
    await page.waitForTimeout(1000)
    const shot117 = path.join(SCREENSHOT_DIR, '117-performance-lab-session-replay.png')
    await page.screenshot({ path: shot117 })
    console.log('[Phase 8] Saved: 117-performance-lab-session-replay.png')

    // ── 8. Global Rating Leaderboard (Screenshot 118) ────────────────
    console.log('[Phase 8] Capturing Screenshot 118: Leaderboards Rating...')
    await page.goto('http://localhost:5174/leaderboards', { waitUntil: 'networkidle' })
    await page.waitForTimeout(1200)
    const shot118 = path.join(SCREENSHOT_DIR, '118-leaderboards-global-rating.png')
    await page.screenshot({ path: shot118 })
    console.log('[Phase 8] Saved: 118-leaderboards-global-rating.png')

    // ── 9. Speed Records Leaderboard (Screenshot 119) ────────────────
    console.log('[Phase 8] Capturing Screenshot 119: Leaderboards Speed Records...')
    const speedTab = page.getByRole('button', { name: /Top Speed/i })
    await speedTab.click()
    await page.waitForTimeout(1000)
    const shot119 = path.join(SCREENSHOT_DIR, '119-leaderboards-top-speed.png')
    await page.screenshot({ path: shot119 })
    console.log('[Phase 8] Saved: 119-leaderboards-top-speed.png')

    // ── 10. Dashboard Integration (Screenshot 120) ───────────────────
    console.log('[Phase 8] Capturing Screenshot 120: Dashboard Division Integration...')
    await page.goto('http://localhost:5174/dashboard', { waitUntil: 'networkidle' })
    await page.waitForTimeout(1200)
    const shot120 = path.join(SCREENSHOT_DIR, '120-dashboard-integration.png')
    await page.screenshot({ path: shot120 })
    console.log('[Phase 8] Saved: 120-dashboard-integration.png')

    console.log('[Phase 8] Complete: All 10 screenshots captured successfully!')
  } catch (err) {
    console.error('[Phase 8] Browser verification error:', err)
    throw err
  } finally {
    await browser.close()
    viteProc.kill('SIGTERM')
    console.log('[Phase 8] Browser & server teardown complete.')
  }
}

runVerification()
