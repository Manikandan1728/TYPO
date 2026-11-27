import { chromium } from '@playwright/test'
import { spawn } from 'child_process'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const SCREENSHOTS_DIR = path.join(ROOT_DIR, 'screenshots')

if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true })
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitForServer(url, maxAttempts = 50) {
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

async function runBrowserVerification() {
  console.log('--- Starting Playwright Browser Verification ---')

  // 1. Start backend and preview servers
  const PORT = 4173
  const BACKEND_PORT = 3001
  const SERVER_URL = `http://127.0.0.1:${PORT}/writing`
  const BACKEND_URL = `http://127.0.0.1:${BACKEND_PORT}/api/v1/health`

  console.log(`Starting Wordpace backend on port ${BACKEND_PORT}...`)
  const backendProcess = spawn('npm.cmd', ['run', 'dev'], {
    cwd: path.join(ROOT_DIR, 'server'),
    shell: true,
    stdio: 'ignore',
  })

  console.log(`Starting Vite preview on port ${PORT}...`)
  const serverProcess = spawn('npm.cmd', ['run', 'preview', '--', '--port', String(PORT), '--host', '127.0.0.1'], {
    cwd: ROOT_DIR,
    shell: true,
    stdio: 'ignore',
  })

  try {
    const isBackendReady = await waitForServer(BACKEND_URL, 60)
    console.log(`Backend server ready: ${isBackendReady}`)
    const isReady = await waitForServer(SERVER_URL, 50)
    if (!isReady) {
      throw new Error(`Server failed to start at ${SERVER_URL} within 25 seconds.`)
    }
    console.log('Vite preview server is ready.')

    // 2. Launch Chromium (using local Chrome channel)
    const browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
    })

    // ── Test 1: Desktop 1440px Workflow ──────────────────────────────
    console.log('\n[1/4] Running Desktop 1440px Verification...')
    const context1440 = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    })
    const page1440 = await context1440.newPage()

    // A. Session Setup
    await page1440.goto(SERVER_URL, { waitUntil: 'networkidle' })
    await page1440.waitForSelector('text=Configure Your Writing Session')
    await page1440.screenshot({
      path: path.join(SCREENSHOTS_DIR, '01-session-setup-1440px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 01-session-setup-1440px.png')

    // B. Custom Duration Verification
    await page1440.click('button:has-text("Custom")')
    await page1440.waitForSelector('input[aria-label="Custom duration in minutes"]')
    await page1440.fill('input[aria-label="Custom duration in minutes"]', '20')

    // C. Topic Library Modal
    await page1440.click('button:has-text("Browse All Topics")')
    await page1440.waitForSelector('text=Essay Topic Library')
    await sleep(400)
    await page1440.screenshot({
      path: path.join(SCREENSHOTS_DIR, '02-topic-library-1440px.png'),
    })
    console.log('✓ Captured: 02-topic-library-1440px.png')

    // Filter by Technology and select topic
    await page1440.fill('input[placeholder*="Search topics"]', 'Artificial Intelligence')
    await sleep(300)
    const selectBtn = page1440.locator('button:has-text("Select Topic")').first()
    await selectBtn.click()
    await sleep(300)

    // D. Start Writing Session
    await page1440.click('button:has-text("Start Writing Session")')
    await page1440.waitForSelector('textarea[aria-label="Essay composition editor"]')
    console.log('✓ Writing session started successfully.')

    // E. Type in Editor and inspect live metrics
    const textarea = page1440.locator('textarea[aria-label="Essay composition editor"]')
    await textarea.click()
    const sampleEssay = `Artificial intelligence is fundamentally reshaping the landscape of intellectual creation, legal attribution, and modern scholarship.
Rather than viewing automated neural architectures as replacements for original human voice, educators must emphasize cognitive discernment, ethical inquiry, and dialectical synthesis.
When students compose essays with deliberate practice and disciplined focus, they bridge the vital divide between the speed of thought and the enduring craft of language.
This paragraph demonstrates complete lifecycle verification for the Wordpace Intelligent Writing Studio.`

    await textarea.fill(sampleEssay)
    await sleep(1200) // Allow metrics to tick and autosave to trigger

    await page1440.screenshot({
      path: path.join(SCREENSHOTS_DIR, '03-active-session-1440px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 03-active-session-1440px.png')

    // F. Focus Mode
    await page1440.click('button:has-text("Focus Mode")')
    await page1440.waitForSelector('button:has-text("Exit Focus")')
    await sleep(300)
    await page1440.screenshot({
      path: path.join(SCREENSHOTS_DIR, '04-focus-mode-1440px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 04-focus-mode-1440px.png')

    // Exit Focus Mode
    await page1440.click('button:has-text("Exit Focus")')
    await sleep(300)

    // G. Submit Essay
    await page1440.click('button:has-text("Submit Essay")')
    await page1440.waitForSelector('text=Writing Studio Report')
    await page1440.waitForSelector('text=Performance Analytics')
    // Wait for AI qualitative evaluation to complete and render
    await page1440.waitForSelector('text=Qualitative Writing Analysis')
    await sleep(600)
    await page1440.screenshot({
      path: path.join(SCREENSHOTS_DIR, '05-session-report-1440px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 05-session-report-1440px.png')

    // Capture expanded AI evaluation criterion
    await page1440.screenshot({
      path: path.join(SCREENSHOTS_DIR, '11-ai-evaluation-report-1440px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 11-ai-evaluation-report-1440px.png')

    // Expand second criterion (Grammar & Mechanics)
    const grammarCriterionBtn = page1440.locator('button:has-text("Grammar & Mechanics")').first()
    if (await grammarCriterionBtn.isVisible()) {
      await grammarCriterionBtn.click()
      await sleep(300)
      await page1440.screenshot({
        path: path.join(SCREENSHOTS_DIR, '12-ai-criterion-detail-1440px.png'),
        fullPage: true,
      })
      console.log('✓ Captured: 12-ai-criterion-detail-1440px.png')
    }

    // H. Writing History
    await page1440.click('button:has-text("Writing History")')
    await page1440.waitForSelector('text=Writing Session History')
    await sleep(500)
    await page1440.screenshot({
      path: path.join(SCREENSHOTS_DIR, '06-writing-history-1440px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 06-writing-history-1440px.png')

    await context1440.close()

    // ── Test 2: Desktop Standard 1280px ──────────────────────────────
    console.log('\n[2/4] Running Desktop 1280px Verification...')
    const context1280 = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    })
    const page1280 = await context1280.newPage()
    await page1280.goto(SERVER_URL, { waitUntil: 'networkidle' })
    await page1280.waitForSelector('text=Configure Your Writing Session')
    await page1280.screenshot({
      path: path.join(SCREENSHOTS_DIR, '07-session-setup-1280px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 07-session-setup-1280px.png')
    await context1280.close()

    // ── Test 3: Tablet 768px ──────────────────────────────────────────
    console.log('\n[3/4] Running Tablet 768px Verification...')
    const context768 = await browser.newContext({
      viewport: { width: 768, height: 1024 },
    })
    const page768 = await context768.newPage()
    await page768.goto(SERVER_URL, { waitUntil: 'networkidle' })
    await page768.click('button:has-text("Start Writing Session")')
    await page768.waitForSelector('textarea[aria-label="Essay composition editor"]')
    await page768.locator('textarea[aria-label="Essay composition editor"]').fill('Tablet viewport testing with responsive layout adaptation.')
    await sleep(500)
    await page768.screenshot({
      path: path.join(SCREENSHOTS_DIR, '08-active-session-768px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 08-active-session-768px.png')
    await context768.close()

    // ── Test 4: Mobile 390px (iPhone 14/15) ───────────────────────────
    console.log('\n[4/4] Running Mobile 390px Verification...')
    const context390 = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    const page390 = await context390.newPage()

    // Mobile Setup
    await page390.goto(SERVER_URL, { waitUntil: 'networkidle' })
    await page390.waitForSelector('text=Configure Your Writing Session')
    await page390.screenshot({
      path: path.join(SCREENSHOTS_DIR, '09-mobile-session-setup-390px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 09-mobile-session-setup-390px.png')

    // Mobile Active Editor
    await page390.click('button:has-text("Start Writing Session")')
    await page390.waitForSelector('textarea[aria-label="Essay composition editor"]')
    const mobileEssay = 'Composing on a compact mobile screen with full metrics accessibility, verified text diffing, and native touch interaction across multiple paragraphs.\n\nFurthermore, this ensures responsive layout integrity.'
    await page390.locator('textarea[aria-label="Essay composition editor"]').fill(mobileEssay)
    await sleep(800)
    await page390.screenshot({
      path: path.join(SCREENSHOTS_DIR, '10-mobile-active-editor-390px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 10-mobile-active-editor-390px.png')

    // Mobile Submit and AI Evaluation View
    await page390.click('button:has-text("Submit Essay")')
    await page390.waitForSelector('text=Writing Studio Report')
    await page390.waitForSelector('text=Qualitative Writing Analysis', { timeout: 15000 })
    await sleep(500)
    await page390.screenshot({
      path: path.join(SCREENSHOTS_DIR, '13-ai-evaluation-mobile-390px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 13-ai-evaluation-mobile-390px.png')

    await context390.close()

    // ── Test 5: Typing Arena 1440px Desktop ───────────────────────────
    console.log('\n[5/6] Running Typing Arena Desktop 1440px Verification...')
    const ARENA_URL = `http://127.0.0.1:${PORT}/arena`
    const contextArena1440 = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    })
    const pageArena = await contextArena1440.newPage()
    await pageArena.goto(ARENA_URL, { waitUntil: 'networkidle' })
    await pageArena.waitForSelector('text=Grand Prix')
    await sleep(600)
    await pageArena.screenshot({
      path: path.join(SCREENSHOTS_DIR, '14-typing-arena-race-1440px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 14-typing-arena-race-1440px.png')

    // Start race countdown and capture active race
    await pageArena.click('button:has-text("Start Race")')
    await sleep(1500)
    await pageArena.screenshot({
      path: path.join(SCREENSHOTS_DIR, '15-typing-arena-racing-1440px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 15-typing-arena-racing-1440px.png')

    // Camera Switcher Views
    if (await pageArena.locator('button:has-text("Chase")').count() > 0) {
      await pageArena.click('button:has-text("Chase")')
      await sleep(400)
      await pageArena.screenshot({
        path: path.join(SCREENSHOTS_DIR, '21-typing-arena-chase-camera.png'),
        fullPage: true,
      })
      console.log('✓ Captured: 21-typing-arena-chase-camera.png')

      await pageArena.click('button:has-text("Overhead")')
      await sleep(400)
      await pageArena.screenshot({
        path: path.join(SCREENSHOTS_DIR, '22-typing-arena-overhead-camera.png'),
        fullPage: true,
      })
      console.log('✓ Captured: 22-typing-arena-overhead-camera.png')

      await pageArena.click('button:has-text("Cinematic")')
      await sleep(400)
      await pageArena.screenshot({
        path: path.join(SCREENSHOTS_DIR, '23-typing-arena-cinematic-camera.png'),
        fullPage: true,
      })
      console.log('✓ Captured: 23-typing-arena-cinematic-camera.png')

      // Switch back to Isometric
      await pageArena.click('button:has-text("Isometric")')
      await sleep(300)

      // Open Graphics Quality Settings
      await pageArena.click('button:has-text("⚙️")')
      await sleep(300)
      await pageArena.screenshot({
        path: path.join(SCREENSHOTS_DIR, '24-typing-arena-graphics-settings.png'),
        fullPage: true,
      })
      console.log('✓ Captured: 24-typing-arena-graphics-settings.png')
      await pageArena.click('button:has-text("Done")')
      await sleep(200)

      // Test 2D Fallback Switcher
      await pageArena.click('button:has-text("2D")')
      await sleep(300)
      await pageArena.screenshot({
        path: path.join(SCREENSHOTS_DIR, '25-typing-arena-2d-fallback.png'),
        fullPage: true,
      })
      console.log('✓ Captured: 25-typing-arena-2d-fallback.png')

      // Return to 3D
      if (await pageArena.locator('button:has-text("Try 3D Mode")').count() > 0) {
        await pageArena.click('button:has-text("Try 3D Mode")')
        await sleep(300)
      }
    }

    // Reset and switch to Time mode
    await pageArena.click('button:has-text("Reset")')
    await sleep(300)
    await pageArena.click('button:has-text("Time")')
    await sleep(300)
    await pageArena.screenshot({
      path: path.join(SCREENSHOTS_DIR, '16-typing-arena-time-mode-1440px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 16-typing-arena-time-mode-1440px.png')

    // Open History Modal
    await pageArena.click('button:has-text("History & Records")')
    await pageArena.waitForSelector('text=Typing & Race History')
    await sleep(300)
    await pageArena.screenshot({
      path: path.join(SCREENSHOTS_DIR, '17-typing-history-modal-1440px.png'),
    })
    console.log('✓ Captured: 17-typing-history-modal-1440px.png')
    await pageArena.click('button:has-text("Close")')
    await contextArena1440.close()

    // ── Test 6: Responsive Arena (1280px, 768px, 390px) ───────────────
    console.log('\n[6/6] Running Typing Arena Responsive Verifications...')

    // 1280px
    const ctx1280 = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const p1280 = await ctx1280.newPage()
    await p1280.goto(ARENA_URL, { waitUntil: 'networkidle' })
    await p1280.screenshot({
      path: path.join(SCREENSHOTS_DIR, '18-typing-arena-1280px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 18-typing-arena-1280px.png')
    await ctx1280.close()

    // 768px Tablet
    const ctx768 = await browser.newContext({ viewport: { width: 768, height: 1024 } })
    const p768 = await ctx768.newPage()
    await p768.goto(ARENA_URL, { waitUntil: 'networkidle' })
    await p768.screenshot({
      path: path.join(SCREENSHOTS_DIR, '19-typing-arena-768px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 19-typing-arena-768px.png')
    await ctx768.close()

    // 390px Mobile
    const ctx390 = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    const p390 = await ctx390.newPage()
    await p390.goto(ARENA_URL, { waitUntil: 'networkidle' })
    await p390.screenshot({
      path: path.join(SCREENSHOTS_DIR, '20-typing-arena-390px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 20-typing-arena-390px.png')
    await ctx390.close()

    // [7/7] Phase 5 Authentication, Dashboard & Social Verifications
    console.log('\n[7/7] Running Phase 5 Authentication & Community Verifications...')
    const ctxAuth = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pAuth = await ctxAuth.newPage()

    // Login Page
    await pAuth.goto(`http://127.0.0.1:${PORT}/login`, { waitUntil: 'networkidle' })
    await pAuth.screenshot({
      path: path.join(SCREENSHOTS_DIR, '26-auth-login-1440px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 26-auth-login-1440px.png')

    // Register Page
    await pAuth.goto(`http://127.0.0.1:${PORT}/register`, { waitUntil: 'networkidle' })
    await pAuth.screenshot({
      path: path.join(SCREENSHOTS_DIR, '27-auth-register-1440px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 27-auth-register-1440px.png')

    // Dashboard Page
    await pAuth.goto(`http://127.0.0.1:${PORT}/dashboard`, { waitUntil: 'networkidle' })
    await sleep(500)
    await pAuth.screenshot({
      path: path.join(SCREENSHOTS_DIR, '28-auth-dashboard-1440px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 28-auth-dashboard-1440px.png')

    // Friends Page
    await pAuth.goto(`http://127.0.0.1:${PORT}/friends`, { waitUntil: 'networkidle' })
    await sleep(500)
    await pAuth.screenshot({
      path: path.join(SCREENSHOTS_DIR, '29-auth-friends-1440px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 29-auth-friends-1440px.png')

    // Settings Page
    await pAuth.goto(`http://127.0.0.1:${PORT}/settings`, { waitUntil: 'networkidle' })
    await sleep(500)
    await pAuth.screenshot({
      path: path.join(SCREENSHOTS_DIR, '30-auth-settings-1440px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 30-auth-settings-1440px.png')

    // Mobile Login (390px)
    const ctxAuthMobile = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    const pAuthMobile = await ctxAuthMobile.newPage()
    await pAuthMobile.goto(`http://127.0.0.1:${PORT}/login`, { waitUntil: 'networkidle' })
    await pAuthMobile.screenshot({
      path: path.join(SCREENSHOTS_DIR, '31-auth-mobile-login-390px.png'),
      fullPage: true,
    })
    console.log('✓ Captured: 31-auth-mobile-login-390px.png')
    await ctxAuthMobile.close()

    await ctxAuth.close()

    await browser.close()

    console.log('\n=== All Playwright Browser Verifications Completed Successfully ===\n')
  } finally {
    // Terminate servers
    try {
      serverProcess.kill('SIGTERM')
    } catch {}
    try {
      backendProcess.kill('SIGTERM')
    } catch {}
  }
}

runBrowserVerification().catch((err) => {
  console.error('Browser verification failed:', err)
  process.exit(1)
})
