/**
 * scripts/verify-rebrand-browser.js
 * Browser smoke verification for TYPO rebranding.
 * Launches Vite + Express, opens key pages with Playwright, and captures high-res screenshots.
 */

import { chromium } from '@playwright/test'
import { spawn } from 'child_process'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const screenshotDir = path.join(rootDir, 'docs', 'screenshots', 'rebrand')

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
  console.log('[TYPO Browser Smoke] Starting backend server on port 3001...')
  const serverProc = spawn('node', ['server/dist/server.js'], {
    cwd: rootDir,
    env: { ...process.env, PORT: '3001', NODE_ENV: 'development', ALLOW_IN_MEMORY_DB: 'true', STORAGE_ENGINE: 'memory' },
    stdio: 'pipe',
  })

  serverProc.stdout.on('data', (d) => process.stdout.write(`[SERVER] ${d}`))
  serverProc.stderr.on('data', (d) => process.stderr.write(`[SERVER ERR] ${d}`))

  console.log('[TYPO Browser Smoke] Starting Vite preview server on port 5174...')
  const viteProc = spawn('npx', ['vite', 'preview', '--port', '5174', '--strictPort'], {
    cwd: rootDir,
    shell: true,
    stdio: 'pipe',
  })

  viteProc.stdout.on('data', (d) => process.stdout.write(`[VITE] ${d}`))
  viteProc.stderr.on('data', (d) => process.stderr.write(`[VITE ERR] ${d}`))

  try {
    await waitForServer('http://localhost:5174', 20000)
    console.log('[TYPO Browser Smoke] Frontend is live on http://localhost:5174')

    const browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    })

    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    })

    const page = await context.newPage()

    // 1. Home page
    console.log('[TYPO Browser Smoke] Navigating to Home Page...')
    await page.goto('http://localhost:5174/', { waitUntil: 'networkidle' })
    await page.waitForTimeout(1000)
    await page.screenshot({ path: path.join(screenshotDir, 'rebrand-01-home.png'), fullPage: false })
    console.log('[TYPO Browser Smoke] Captured rebrand-01-home.png')

    // 2. Login page
    console.log('[TYPO Browser Smoke] Navigating to Login Page...')
    await page.goto('http://localhost:5174/login', { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    await page.screenshot({ path: path.join(screenshotDir, 'rebrand-02-login.png'), fullPage: false })
    console.log('[TYPO Browser Smoke] Captured rebrand-02-login.png')

    // 3. Writing Studio
    console.log('[TYPO Browser Smoke] Navigating to Writing Studio...')
    await page.goto('http://localhost:5174/writing', { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    await page.screenshot({ path: path.join(screenshotDir, 'rebrand-03-writing.png'), fullPage: false })
    console.log('[TYPO Browser Smoke] Captured rebrand-03-writing.png')

    // 4. Performance Lab
    console.log('[TYPO Browser Smoke] Navigating to Performance Lab...')
    await page.goto('http://localhost:5174/analytics', { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    await page.screenshot({ path: path.join(screenshotDir, 'rebrand-04-performance-lab.png'), fullPage: false })
    console.log('[TYPO Browser Smoke] Captured rebrand-04-performance-lab.png')

    // 5. Multiplayer Entry
    console.log('[TYPO Browser Smoke] Navigating to Multiplayer Entry...')
    await page.goto('http://localhost:5174/multiplayer', { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    await page.screenshot({ path: path.join(screenshotDir, 'rebrand-05-multiplayer.png'), fullPage: false })
    console.log('[TYPO Browser Smoke] Captured rebrand-05-multiplayer.png')

    await browser.close()
    console.log('[TYPO Browser Smoke] All 5 screenshots successfully captured.')
  } finally {
    try {
      serverProc.kill('SIGTERM')
    } catch {}
    try {
      viteProc.kill('SIGTERM')
    } catch {}
  }
}

main().catch((err) => {
  console.error('[TYPO Browser Smoke Error]', err)
  process.exit(1)
})
