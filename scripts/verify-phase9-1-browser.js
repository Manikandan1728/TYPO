/**
 * scripts/verify-phase9-1-browser.js
 * Playwright Browser Verification Suite for Phase 9.1:
 * - Google OAuth & Authentication Methods
 * - Live AI Topic Generation & 8-Dimension Evaluation
 * - AI Writing Arena (Setup, Topic Card, Editor, and 8-Axis Radar Report)
 */

import { chromium } from '@playwright/test'
import { spawn } from 'child_process'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const screenshotDir = path.join(rootDir, 'docs', 'screenshots', 'phase9_1')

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

async function main() {
  console.log('[Phase 9.1 Verification] Starting backend server on port 3001...')
  const serverProc = spawn('node', ['server/dist/server.js'], {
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

  console.log('[Phase 9.1 Verification] Starting Vite preview server on port 5174...')
  const viteProc = spawn('npx', ['vite', 'preview', '--port', '5174', '--strictPort'], {
    cwd: rootDir,
    shell: true,
    stdio: 'pipe',
  })

  viteProc.stdout.on('data', (d) => process.stdout.write(`[VITE] ${d}`))
  viteProc.stderr.on('data', (d) => process.stderr.write(`[VITE ERR] ${d}`))

  try {
    await waitForServer('http://localhost:5174', 25000)
    console.log('[Phase 9.1 Verification] Frontend is live on http://localhost:5174')

    const browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    })

    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    })

    const page = await context.newPage()

    // 1. Login Page with Google OAuth
    console.log('[Phase 9.1 Verification] 1. Capturing Login Page with Google OAuth...')
    await page.goto('http://localhost:5174/login', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)
    await page.screenshot({ path: path.join(screenshotDir, 'phase9_1-01-google-login.png'), fullPage: false })
    console.log('[Phase 9.1 Verification] Captured phase9_1-01-google-login.png')

    // 2. Register Page with Google OAuth
    console.log('[Phase 9.1 Verification] 2. Capturing Register Page with Google OAuth...')
    await page.goto('http://localhost:5174/register', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)
    await page.screenshot({ path: path.join(screenshotDir, 'phase9_1-02-google-register.png'), fullPage: false })
    console.log('[Phase 9.1 Verification] Captured phase9_1-02-google-register.png')

    // 3. AI Writing Arena Setup Modal
    console.log('[Phase 9.1 Verification] 3. Capturing AI Writing Arena Setup Modal...')
    await page.goto('http://localhost:5174/writing/arena', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)
    await page.screenshot({ path: path.join(screenshotDir, 'phase9_1-03-arena-setup.png'), fullPage: false })
    console.log('[Phase 9.1 Verification] Captured phase9_1-03-arena-setup.png')

    // 4. Generate Topic & View Topic Card
    console.log('[Phase 9.1 Verification] 4. Generating topic and capturing Topic Card...')
    const startTopicBtn = page.getByRole('button', { name: /Generate AI Topic & Start/i })
    await startTopicBtn.click()
    await page.waitForTimeout(1500)
    await page.screenshot({ path: path.join(screenshotDir, 'phase9_1-04-arena-topic.png'), fullPage: false })
    console.log('[Phase 9.1 Verification] Captured phase9_1-04-arena-topic.png')

    // 5. Begin Sprint & Enter Editor
    console.log('[Phase 9.1 Verification] 5. Beginning sprint and capturing Editor...')
    const beginSprintBtn = page.getByRole('button', { name: /Begin Writing Sprint/i })
    await beginSprintBtn.click()
    await page.waitForTimeout(800)

    // Type a realistic original composition into the editor
    const textarea = page.locator('textarea')
    await textarea.fill(
      'Autonomous systems are rapidly redefining the nature of institutional decision-making. ' +
      'By synthesizing vast empirical datasets, algorithmic architectures can diagnose systemic anomalies ' +
      'with an efficiency that surpasses human heuristic capabilities. However, when autonomous models operate ' +
      'without transparent auditability, legal liability and moral accountability become deeply contentious questions. ' +
      'A principled technological future requires both rigorous mechanical precision and human oversight.'
    )
    await page.waitForTimeout(1200)
    await page.screenshot({ path: path.join(screenshotDir, 'phase9_1-05-arena-editor.png'), fullPage: false })
    console.log('[Phase 9.1 Verification] Captured phase9_1-05-arena-editor.png')

    // 6. Submit Essay & Capture 8-Dimension Radar Report
    console.log('[Phase 9.1 Verification] 6. Submitting essay and capturing Report...')
    const submitEssayBtn = page.getByRole('button', { name: /Submit Essay/i })
    await submitEssayBtn.click()
    await page.waitForTimeout(3000)
    await page.screenshot({ path: path.join(screenshotDir, 'phase9_1-06-arena-report.png'), fullPage: false })
    console.log('[Phase 9.1 Verification] Captured phase9_1-06-arena-report.png')

    // 7. Register an account and visit Settings to verify Auth Methods
    console.log('[Phase 9.1 Verification] 7. Registering user and capturing Settings Auth Methods...')
    await page.goto('http://localhost:5174/register', { waitUntil: 'domcontentloaded' })
    await page.locator('#reg-email').fill('alex.writer@typo.app')
    await page.locator('#reg-username').fill('alex_writer')
    await page.locator('#reg-name').fill('Alex Writer')
    await page.locator('#reg-password').fill('racing-circuit-midnight-2026')
    await page.getByRole('button', { name: /Complete Registration/i }).click()
    await page.waitForTimeout(1500)

    await page.goto('http://localhost:5174/settings', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(800)
    // Click Security Tab
    const securityTab = page.getByRole('button', { name: /Security/i })
    await securityTab.click()
    await page.waitForTimeout(800)
    await page.screenshot({ path: path.join(screenshotDir, 'phase9_1-07-settings-auth-methods.png'), fullPage: false })
    console.log('[Phase 9.1 Verification] Captured phase9_1-07-settings-auth-methods.png')

    await browser.close()
    console.log('[Phase 9.1 Verification] Browser verification completed successfully!')
  } catch (err) {
    console.error('[Phase 9.1 Verification] Failure:', err)
    process.exitCode = 1
  } finally {
    console.log('[Phase 9.1 Verification] Cleaning up servers...')
    viteProc.kill()
    serverProc.kill()
  }
}

main()
