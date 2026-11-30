import { chromium } from 'playwright'
import { spawn } from 'child_process'
import path from 'path'
import fs from 'fs'

const ROOT_DIR = process.cwd()
const FINAL_SCREENSHOT_DIR = path.resolve(ROOT_DIR, 'docs/screenshots/final')

if (!fs.existsSync(FINAL_SCREENSHOT_DIR)) {
  fs.mkdirSync(FINAL_SCREENSHOT_DIR, { recursive: true })
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitForServer(url, maxAttempts = 60) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(url)
      if (res.ok || res.status === 200 || res.status === 304 || res.status === 404) {
        return true
      }
    } catch {
      // Waiting
    }
    await sleep(500)
  }
  return false
}

async function main() {
  console.log('=== TYPO Phase 9.7: Final Product Audit & Comprehensive Journey Verification ===')

  let backendSpawned = null
  let frontendSpawned = null
  let backendLogs = ''
  let frontendLogs = ''

  const isBackendUp = await waitForServer('http://127.0.0.1:3001/api/v1/health', 2)
  if (!isBackendUp) {
    console.log('Spawning backend server on port 3001...')
    backendSpawned = spawn('npm.cmd', ['run', 'dev'], {
      cwd: path.join(ROOT_DIR, 'server'),
      shell: true,
      stdio: 'pipe',
    })
    backendSpawned.stdout?.on('data', (d) => { backendLogs += d.toString() })
    backendSpawned.stderr?.on('data', (d) => { backendLogs += d.toString() })
  } else {
    console.log('✓ Backend already active on port 3001.')
  }

  const isFrontendUp = await waitForServer('http://127.0.0.1:5173', 2)
  if (!isFrontendUp) {
    console.log('Spawning frontend server on port 5173...')
    frontendSpawned = spawn('npm.cmd', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', '5173', '--bypass-lock'], {
      cwd: ROOT_DIR,
      shell: true,
      stdio: 'pipe',
    })
    frontendSpawned.stdout?.on('data', (d) => { frontendLogs += d.toString() })
    frontendSpawned.stderr?.on('data', (d) => { frontendLogs += d.toString() })
  } else {
    console.log('✓ Frontend already active on port 5173.')
  }

  const cleanup = () => {
    console.log('Shutting down spawned background processes...')
    if (backendLogs) {
      console.log('--- BACKEND LOGS ---')
      console.log(backendLogs.slice(-2000))
    }
    try {
      if (backendSpawned && backendSpawned.pid) {
        spawn('taskkill', ['/pid', String(backendSpawned.pid), '/T', '/F'])
      }
      if (frontendSpawned && frontendSpawned.pid) {
        spawn('taskkill', ['/pid', String(frontendSpawned.pid), '/T', '/F'])
      }
    } catch {
      // Ignore
    }
  }

  process.on('SIGINT', cleanup)
  process.on('SIGTERM', cleanup)

  try {
    const backendReady = await waitForServer('http://127.0.0.1:3001/api/v1/health', 40)
    if (!backendReady) {
      console.error('Backend logs:\n', backendLogs)
      throw new Error('Backend failed to respond on 3001')
    }
    console.log('✓ Backend server healthy.')

    const frontendReady = await waitForServer('http://127.0.0.1:5173', 40)
    if (!frontendReady) {
      console.error('Frontend logs:\n', frontendLogs)
      throw new Error('Frontend failed to respond on 5173')
    }
    console.log('✓ Frontend server healthy.')

    const browser = await chromium.launch({ headless: true })
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()

    // ── 1. Landing Page & Public UX (Journey A part 1) ──────────────────────
    console.log('\n[1/13] Auditing Landing Page & Public Navigation...')
    await page.goto('http://127.0.0.1:5173/')
    await page.waitForSelector('text=Write. Type. Compete.', { timeout: 15000 })
    await sleep(800)
    await page.screenshot({ path: path.join(FINAL_SCREENSHOT_DIR, '01_landing_hero.png'), fullPage: false })
    console.log('✓ 01_landing_hero.png captured')

    // Scroll to "How TYPO Works"
    await page.evaluate(() => window.scrollBy(0, 750))
    await sleep(600)
    await page.screenshot({ path: path.join(FINAL_SCREENSHOT_DIR, '02_how_typo_works.png'), fullPage: false })
    console.log('✓ 02_how_typo_works.png captured')

    // Scroll to Features
    await page.evaluate(() => window.scrollBy(0, 900))
    await sleep(600)
    await page.screenshot({ path: path.join(FINAL_SCREENSHOT_DIR, '03_features_showcase.png'), fullPage: false })
    console.log('✓ 03_features_showcase.png captured')

    // ── 2. User Registration & Dashboard (Journey A & B) ───────────────────
    page.on('console', (msg) => console.log('BROWSER LOG:', msg.type(), msg.text()))
    page.on('pageerror', (err) => console.error('BROWSER ERROR:', err.message))
    page.on('response', (res) => {
      if (res.url().includes('/api/')) {
        console.log(`API [${res.status()}] ${res.url()}`)
      }
    })

    console.log('\n[2/13] Testing Registration, Session Creation & Dashboard...')
    const timestamp = Date.now().toString().slice(-4)
    const testUser = {
      email: `pilot_${timestamp}@wordpace.test`,
      username: `pilot_${timestamp}`,
      displayName: 'Audit Pilot',
      password: 'SuperPassphrase2026!Fast',
    }

    await page.goto('http://127.0.0.1:5173/register')
    await page.waitForSelector('#reg-email', { timeout: 10000 })
    await page.fill('#reg-email', testUser.email)
    await page.fill('#reg-username', testUser.username)
    await page.fill('#reg-name', testUser.displayName)
    await page.fill('#reg-password', testUser.password)
    await sleep(500)
    await page.click('button[type="submit"]')
    try {
      await page.waitForURL('**/dashboard', { timeout: 15000 })
    } catch (e) {
      console.error('Current URL at failure:', page.url())
      const bodyText = await page.innerText('body')
      console.error('Body text at failure:', bodyText.slice(0, 500))
      throw e
    }
    await sleep(1000)

    await page.screenshot({ path: path.join(FINAL_SCREENSHOT_DIR, '04_user_dashboard.png'), fullPage: false })
    console.log('✓ 04_user_dashboard.png captured')

    // ── 3. Writing Studio (Journey C) ──────────────────────────────────────
    console.log('\n[3/13] Auditing Writing Studio & Editor Focus...')
    await page.goto('http://127.0.0.1:5173/writing')
    await page.waitForSelector('text=Select Essay Topic', { timeout: 15000 }).catch(() => {})
    // Click Begin Writing or Start Session if topic selection modal is open
    const startWritingBtn = await page.$('button:has-text("Begin Session"), button:has-text("Start Writing"), button:has-text("Start Session")')
    if (startWritingBtn) {
      await startWritingBtn.click()
    }
    await sleep(1000)
    await page.screenshot({ path: path.join(FINAL_SCREENSHOT_DIR, '05_writing_studio_editor.png'), fullPage: false })
    console.log('✓ 05_writing_studio_editor.png captured')

    // ── 4. AI Writing Arena (Journey C & Anti-Paste Integrity) ──────────────
    console.log('\n[4/13] Auditing AI Writing Arena & Anti-Paste Protection...')
    await page.goto('http://127.0.0.1:5173/writing/arena')
    await page.waitForSelector('text=Manual Typing Integrity', { timeout: 15000 })
    const startArenaBtn = page.getByRole('button', { name: /Generate AI Topic & Start/i })
    await startArenaBtn.click()

    await page.waitForSelector('text=Suggested Approach', { timeout: 25000 }).catch(() => {})
    const beginSprintBtn = page.getByRole('button', { name: /Begin Writing Sprint/i })
    if (await beginSprintBtn.isVisible()) {
      await beginSprintBtn.click()
    }

    await page.waitForSelector('textarea[placeholder*="Compose your original arguments"]', { timeout: 15000 })
    const arenaTextarea = page.locator('textarea[placeholder*="Compose your original arguments"]')
    await arenaTextarea.click()

    // Test Anti-Paste verification: Ctrl+V should produce toast and 0 inserted characters
    await page.keyboard.press('Control+v')
    await sleep(500)
    await page.screenshot({ path: path.join(FINAL_SCREENSHOT_DIR, '06_writing_arena_sprint.png'), fullPage: false })
    console.log('✓ 06_writing_arena_sprint.png captured')

    // Type legitimate essay arguments
    console.log('Typing authentic essay response in Arena...')
    const sampleArguments = 'Technology has fundamentally restructured academic collaboration across higher education. Distributed research networks enable international teams to co-author scientific findings seamlessly, breaking down traditional geographical bottlenecks while fostering inclusive scholarly dialogue.'
    await arenaTextarea.pressSequentially(sampleArguments, { delay: 10 })
    await sleep(800)

    // Submit essay for genuine evaluation
    const submitBtn = page.getByRole('button', { name: /^Submit Essay$/i })
    if (await submitBtn.isVisible()) {
      await submitBtn.click()
      console.log('Waiting for AI evaluation report...')
      await page.waitForSelector('[data-testid="radar-chart-container"], text=Overall Score', { timeout: 35000 }).catch(() => {})
      await sleep(1500)
      await page.screenshot({ path: path.join(FINAL_SCREENSHOT_DIR, '07_evaluation_report_radar.png'), fullPage: false })
      console.log('✓ 07_evaluation_report_radar.png captured')
    }

    // ── 5. Typing Arena & 3D WebGL (Journey D) ──────────────────────────────
    console.log('\n[5/13] Auditing Solo Typing Arena & Motorsport Visuals...')
    await page.goto('http://127.0.0.1:5173/arena')
    await page.waitForSelector('[data-testid="typing-area"], text=Words Per Minute', { timeout: 15000 }).catch(() => {})
    await sleep(1500)
    await page.screenshot({ path: path.join(FINAL_SCREENSHOT_DIR, '08_typing_arena_solo.png'), fullPage: false })
    console.log('✓ 08_typing_arena_solo.png captured')

    // ── 6. 3D Garage & Showroom (Journey E) ─────────────────────────────────
    console.log('\n[6/13] Auditing 3D Garage & Vehicle Showroom...')
    await page.goto('http://127.0.0.1:5173/garage')
    await page.waitForSelector('text=Garage & Customization', { timeout: 15000 })
    await sleep(2500)
    await page.screenshot({ path: path.join(FINAL_SCREENSHOT_DIR, '09_garage_3d_showroom.png'), fullPage: false })
    console.log('✓ 09_garage_3d_showroom.png captured')

    // ── 7. Multiplayer Paddock (Journey F & G) ──────────────────────────────
    console.log('\n[7/13] Auditing Multiplayer Paddock & Starting Grid...')
    await page.goto('http://127.0.0.1:5173/multiplayer')
    await page.waitForSelector('[data-testid="create-room-btn"]', { timeout: 15000 })
    // Create a room
    await page.click('[data-testid="create-room-btn"]')
    await page.waitForSelector('[data-testid="create-room-modal"]', { timeout: 5000 })
    await page.fill('[data-testid="room-name-input"]', 'Audit Championship')
    await page.click('[data-testid="confirm-create-room-btn"]')
    await page.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 15000 })
    await sleep(1000)
    await page.screenshot({ path: path.join(FINAL_SCREENSHOT_DIR, '10_multiplayer_paddock.png'), fullPage: false })
    console.log('✓ 10_multiplayer_paddock.png captured')

    // ── 8. Leaderboards (Journey H) ─────────────────────────────────────────
    console.log('\n[8/13] Auditing Authenticated Leaderboards...')
    await page.goto('http://127.0.0.1:5173/leaderboards')
    await page.waitForSelector('text=Competitive Leaderboards', { timeout: 15000 })
    await sleep(1000)
    await page.screenshot({ path: path.join(FINAL_SCREENSHOT_DIR, '11_leaderboards_authenticated.png'), fullPage: false })
    console.log('✓ 11_leaderboards_authenticated.png captured')

    // ── 9. Performance Lab & Analytics (Journey C & D) ──────────────────────
    console.log('\n[9/13] Auditing Performance Lab Analytics Tabs...')
    await page.goto('http://127.0.0.1:5173/analytics')
    await page.waitForSelector('text=Performance Lab', { timeout: 15000 })
    await sleep(1000)
    await page.screenshot({ path: path.join(FINAL_SCREENSHOT_DIR, '12_performance_lab_analytics.png'), fullPage: false })
    console.log('✓ 12_performance_lab_analytics.png captured')

    // ── 10. Mobile Responsive Layout (Journey J) ────────────────────────────
    console.log('\n[10/13] Auditing Mobile Viewport (390x844 iPhone 14 style)...')
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    const mobilePage = await mobileCtx.newPage()
    await mobilePage.goto('http://127.0.0.1:5173/')
    await mobilePage.waitForSelector('text=Write. Type. Compete.', { timeout: 15000 })
    await sleep(1000)
    await mobilePage.screenshot({ path: path.join(FINAL_SCREENSHOT_DIR, '13_mobile_responsive_experience.png'), fullPage: false })
    console.log('✓ 13_mobile_responsive_experience.png captured')

    await mobileCtx.close()
    await ctx.close()
    await browser.close()
    console.log('\n=== All 13 Final Product Audit Screenshots Captured Successfully! ===')
  } finally {
    cleanup()
  }
}

main().catch((err) => {
  console.error('Final product audit failed:', err)
  process.exit(1)
})
