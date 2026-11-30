/**
 * scripts/verify-phase9-2-browser.js
 * Playwright Browser Verification Suite for Phase 9.2:
 * 1. Random characters / gibberish detection -> Content Not Evaluable card (no radar, no fabricated score)
 * 2. Legitimate evaluated essay -> 8-dimension radar chart, weighted score, proficiency tier
 * 3. Independent typing telemetry preserved (Composition WPM, Gross WPM, keystrokes)
 * 4. IELTS exam band estimate displayed only for exam categories
 * 5. Performance Lab analytics exclusion for non-evaluable sessions
 */

import { chromium } from '@playwright/test'
import { spawn } from 'child_process'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const screenshotDir = path.join(rootDir, 'docs', 'screenshots', 'phase9_2')

if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true })
}

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok || res.status === 200 || res.status === 304) {
        return true
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`Server failed to respond at ${url} within ${timeoutMs}ms`)
}

async function isServerUp(url) {
  try {
    const res = await fetch(url)
    return res.ok || res.status === 200 || res.status === 304
  } catch {
    return false
  }
}

async function main() {
  let serverProc = null
  let viteProc = null

  if (await isServerUp('http://127.0.0.1:3001/api/v1/health')) {
    console.log('[Phase 9.2 Verification] Backend server is already running on port 3001.')
  } else {
    console.log('[Phase 9.2 Verification] Starting backend server on port 3001...')
    serverProc = spawn('node', ['server/dist/server.js'], {
      cwd: rootDir,
      env: {
        ...process.env,
        PORT: '3001',
        NODE_ENV: 'development',
        ALLOW_IN_MEMORY_DB: 'true',
        STORAGE_ENGINE: 'memory',
        AI_PROVIDER: 'mock',
      },
      stdio: 'pipe',
    })
    serverProc.stdout.on('data', (d) => process.stdout.write(`[SERVER] ${d}`))
    serverProc.stderr.on('data', (d) => process.stderr.write(`[SERVER ERR] ${d}`))
  }

  if (await isServerUp('http://localhost:5174')) {
    console.log('[Phase 9.2 Verification] Vite preview server is already running on port 5174.')
  } else {
    console.log('[Phase 9.2 Verification] Starting Vite preview server on port 5174...')
    viteProc = spawn('npx', ['vite', 'preview', '--port', '5174', '--strictPort'], {
      cwd: rootDir,
      shell: true,
      stdio: 'pipe',
    })
    viteProc.stdout.on('data', (d) => process.stdout.write(`[VITE] ${d}`))
    viteProc.stderr.on('data', (d) => process.stderr.write(`[VITE ERR] ${d}`))
  }

  try {
    await waitForServer('http://localhost:5174', 25000)
    console.log('[Phase 9.2 Verification] Frontend is live on http://localhost:5174')

    const browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    })

    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    })

    const page = await context.newPage()

    // ──────────────────────────────────────────────────────────────────────────
    // 1. Non-Evaluable Submission (Gibberish / Random characters)
    // ──────────────────────────────────────────────────────────────────────────
    console.log('[Phase 9.2 Verification] 1. Testing non-evaluable submission with random characters...')
    await page.goto('http://localhost:5174/writing/arena', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)

    // Generate topic
    const startTopicBtn = page.getByRole('button', { name: /Generate AI Topic & Start/i })
    await startTopicBtn.click()
    await page.waitForTimeout(1000)

    // Begin sprint
    const beginSprintBtn = page.getByRole('button', { name: /Begin Writing Sprint/i })
    await beginSprintBtn.click()
    await page.waitForTimeout(600)

    // Type random keyboard characters (12 whitespace-separated tokens)
    const textarea = page.locator('textarea')
    await textarea.fill('asdfghjkl qwertyuiop zxcvbnm qwrtyp sdfghjkl lkjhgfdsazxcvbnm mnbvcxzlkjhg poiuytrewq asdfghjkl zxcvbnm qwrtyp sdfghjkl')
    await page.waitForTimeout(1000)

    // Submit essay
    const submitBtn = page.getByRole('button', { name: /Submit Essay/i })
    await submitBtn.click()
    await page.waitForTimeout(2000)

    // Verify "Content Not Evaluable" card is visible
    await page.waitForSelector('text=Content Not Evaluable', { timeout: 10000 })
    await page.waitForTimeout(1000)

    await page.screenshot({
      path: path.join(screenshotDir, '01_random_characters_not_evaluable.png'),
      fullPage: false,
    })
    console.log('[Phase 9.2 Verification] Captured 01_random_characters_not_evaluable.png')

    // ──────────────────────────────────────────────────────────────────────────
    // 2. Typing Telemetry Preserved Separately
    // ──────────────────────────────────────────────────────────────────────────
    console.log('[Phase 9.2 Verification] 2. Capturing independent typing telemetry...')
    await page.screenshot({
      path: path.join(screenshotDir, '03_typing_telemetry_independent.png'),
      fullPage: false,
    })
    console.log('[Phase 9.2 Verification] Captured 03_typing_telemetry_independent.png')

    // ──────────────────────────────────────────────────────────────────────────
    // 3. Legitimate Evaluated Essay
    // ──────────────────────────────────────────────────────────────────────────
    console.log('[Phase 9.2 Verification] 3. Testing meaningful essay evaluation...')
    const anotherSprintBtn = page.getByRole('button', { name: /Start Another Sprint/i }).first()
    await anotherSprintBtn.click()
    await page.waitForTimeout(1000)

    // Generate topic
    await page.getByRole('button', { name: /Generate AI Topic & Start/i }).first().click()
    await page.waitForTimeout(1000)

    // Begin sprint
    await page.getByRole('button', { name: /Begin Writing Sprint/i }).first().click()
    await page.waitForTimeout(600)

    // Type meaningful essay
    await page.locator('textarea').fill(
      'Autonomous systems and algorithmic accountability represent one of the most critical legal challenges of our era. ' +
      'When deep learning models make consequential decisions in lending, healthcare, or autonomous navigation, traditional liability doctrines fail. ' +
      'Deploying organizations that profit from automation must bear enterprise strict liability, backed by statutory surety bonds. ' +
      'Furthermore, software developers must adhere to rigorous fairness audits and counterfactual validation to ensure algorithmic justice. ' +
      'A stratified regulatory framework provides protection for affected citizens while enabling continued technological innovation.'
    )
    await page.waitForTimeout(1200)

    // Submit essay
    await page.getByRole('button', { name: /Submit Essay/i }).first().click()
    await page.waitForTimeout(2500)

    // Verify radar chart / evaluation report is rendered
    await page.waitForSelector('text=AI Score', { timeout: 15000 })
    await page.waitForTimeout(1000)

    await page.screenshot({
      path: path.join(screenshotDir, '02_meaningful_essay_evaluated.png'),
      fullPage: false,
    })
    console.log('[Phase 9.2 Verification] Captured 02_meaningful_essay_evaluated.png')

    // ──────────────────────────────────────────────────────────────────────────
    // 4. IELTS Exam Band Estimate
    // ──────────────────────────────────────────────────────────────────────────
    console.log('[Phase 9.2 Verification] 4. Testing IELTS category exam band estimate...')
    await page.getByRole('button', { name: /Start Another Sprint/i }).first().click()
    await page.waitForTimeout(1000)

    // Select category: ielts
    await page.getByRole('button', { name: /IELTS Academic/i }).click()
    await page.waitForTimeout(500)

    await page.getByRole('button', { name: /Generate AI Topic & Start/i }).first().click()
    await page.waitForTimeout(1000)

    await page.getByRole('button', { name: /Begin Writing Sprint/i }).first().click()
    await page.waitForTimeout(600)

    await page.locator('textarea').fill(
      'Global urbanization has accelerated significantly in recent decades, leading to considerable economic expansion in metropolitan areas while contributing to rural depopulation. ' +
      'On the one hand, centralized cities concentrate technological innovation, research institutions, and diverse employment prospects, which undeniably fuels national prosperity. ' +
      'On the other hand, rural areas face severe demographic decline and decaying public services as younger generations migrate toward cities. ' +
      'In conclusion, I believe national policymakers must distribute public funding equitably to revitalize rural economies while sustaining urban infrastructure.'
    )
    await page.waitForTimeout(1200)

    await page.getByRole('button', { name: /Submit Essay/i }).first().click()
    await page.waitForTimeout(2500)

    // Verify IELTS Band is displayed
    await page.waitForSelector('text=Est. IELTS Band', { timeout: 15000 })
    await page.waitForTimeout(1000)

    await page.screenshot({
      path: path.join(screenshotDir, '04_ielts_exam_band_estimate.png'),
      fullPage: false,
    })
    console.log('[Phase 9.2 Verification] Captured 04_ielts_exam_band_estimate.png')

    // ──────────────────────────────────────────────────────────────────────────
    // 5. Performance Lab Analytics Exclusion
    // ──────────────────────────────────────────────────────────────────────────
    console.log('[Phase 9.2 Verification] 5. Capturing Performance Lab analytics...')
    await page.goto('http://localhost:5174/analytics', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)

    // Switch to Writing Analytics Tab
    const writingTab = page.getByRole('button', { name: /Writing/i })
    if (await writingTab.isVisible()) {
      await writingTab.click()
      await page.waitForTimeout(1000)
    }

    await page.screenshot({
      path: path.join(screenshotDir, '05_performance_lab_analytics_exclusion.png'),
      fullPage: false,
    })
    console.log('[Phase 9.2 Verification] Captured 05_performance_lab_analytics_exclusion.png')

    await browser.close()
    console.log('[Phase 9.2 Verification] All browser screenshots successfully captured!')
  } catch (err) {
    console.error('[Phase 9.2 Verification] Failure:', err)
    process.exitCode = 1
  } finally {
    console.log('[Phase 9.2 Verification] Cleaning up servers...')
    viteProc?.kill()
    serverProc?.kill()
  }
}

main()
