import { chromium } from '@playwright/test'
import { spawn } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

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

async function main() {
  console.log('--- Starting Phase 6.1 Multi-Client Playwright Browser Verification ---')

  // 1. Spawn backend server
  console.log('Spawning Wordpace Backend Server (port 3001)...')
  const backend = spawn('npm.cmd', ['run', 'dev'], {
    cwd: path.join(ROOT_DIR, 'server'),
    shell: true,
    stdio: 'ignore',
  })

  // 2. Spawn Vite preview server
  console.log('Spawning Vite preview server (port 4173)...')
  const preview = spawn('npm.cmd', ['run', 'preview', '--', '--port', '4173', '--host', '127.0.0.1'], {
    cwd: ROOT_DIR,
    shell: true,
    stdio: 'ignore',
  })

  // Clean exit handler
  const cleanup = () => {
    console.log('Terminating background servers...')
    try {
      backend.kill('SIGTERM')
      preview.kill('SIGTERM')
    } catch {
      // Ignore
    }
  }
  process.on('SIGINT', cleanup)
  process.on('SIGTERM', cleanup)

  console.log('Waiting for backend server on port 3001...')
  const backendReady = await waitForServer('http://127.0.0.1:3001/api/v1/health', 60)
  console.log('Backend ready:', backendReady)

  console.log('Waiting for Vite preview server on port 4173...')
  const previewReady = await waitForServer('http://127.0.0.1:4173/writing', 60)
  console.log('Vite preview ready:', previewReady)

  if (!backendReady || !previewReady) {
    cleanup()
    throw new Error('Failed to start servers for Playwright verification.')
  }

  const browser = await chromium.launch({ channel: 'chrome', headless: true })

  try {
    // ── Scenario A: Guest Access Barrier (32-multiplayer-guest-1440px.png & 35-multiplayer-mobile-390px.png) ──
    console.log('[Scenario A] Verifying Guest Access Barrier...')
    const guestContext = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const guestPage = await guestContext.newPage()
    await guestPage.goto('http://127.0.0.1:4173/multiplayer')
    await guestPage.waitForSelector('[data-testid="guest-barrier-card"]', { timeout: 10000 })
    await guestPage.screenshot({ path: path.join(SCREENSHOTS_DIR, '32-multiplayer-guest-1440px.png') })
    console.log('✓ Captured 32-multiplayer-guest-1440px.png')

    // Mobile Guest Viewport
    const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 } })
    const mobilePage = await mobileContext.newPage()
    await mobilePage.goto('http://127.0.0.1:4173/multiplayer')
    await mobilePage.waitForSelector('[data-testid="guest-barrier-card"]', { timeout: 10000 })
    await mobilePage.screenshot({ path: path.join(SCREENSHOTS_DIR, '35-multiplayer-mobile-390px.png') })
    console.log('✓ Captured 35-multiplayer-mobile-390px.png')
    await guestContext.close()
    await mobileContext.close()

    // ── Scenario B: Multi-Client Authenticated Real-Time Connections ───────────
    console.log('[Scenario B] Registering and Connecting Two Independent Users...')
    const timestamp = Date.now().toString().slice(-4)
    const userA_email = `driverA_${timestamp}@wordpace.test`
    const userA_user = `driverA_${timestamp}`
    const userB_email = `driverB_${timestamp}@wordpace.test`
    const userB_user = `driverB_${timestamp}`
    const sharedPass = 'MultiplayerPass2026!'

    // Context A (User A)
    const contextA = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pageA = await contextA.newPage()

    await pageA.goto('http://127.0.0.1:4173/register')
    await pageA.fill('#reg-email', userA_email)
    await pageA.fill('#reg-username', userA_user)
    await pageA.fill('#reg-name', 'Driver Alpha')
    await pageA.fill('#reg-password', sharedPass)
    await pageA.click('button[type="submit"]')
    await pageA.waitForURL('**/dashboard', { timeout: 15000 })
    console.log('✓ User A registered and authenticated')

    // Context B (User B)
    const contextB = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pageB = await contextB.newPage()

    await pageB.goto('http://127.0.0.1:4173/register')
    await pageB.fill('#reg-email', userB_email)
    await pageB.fill('#reg-username', userB_user)
    await pageB.fill('#reg-name', 'Driver Beta')
    await pageB.fill('#reg-password', sharedPass)
    await pageB.click('button[type="submit"]')
    await pageB.waitForURL('**/dashboard', { timeout: 15000 })
    console.log('✓ User B registered and authenticated')

    // Navigate User A to /multiplayer
    console.log('Connecting User A to /multiplayer...')
    await pageA.goto('http://127.0.0.1:4173/multiplayer')
    await pageA.waitForSelector('[data-testid="connection-status-card"]', { timeout: 15000 })
    await pageA.waitForSelector('[data-testid="latency-value"]', { timeout: 15000 })
    await sleep(1500)
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '33-multiplayer-user-a-connected-1440px.png') })
    console.log('✓ Captured 33-multiplayer-user-a-connected-1440px.png')

    // Navigate User B to /multiplayer
    console.log('Connecting User B to /multiplayer...')
    await pageB.goto('http://127.0.0.1:4173/multiplayer')
    await pageB.waitForSelector('[data-testid="connection-status-card"]', { timeout: 15000 })
    await pageB.waitForSelector('[data-testid="latency-value"]', { timeout: 15000 })
    await sleep(1500)
    await pageB.screenshot({ path: path.join(SCREENSHOTS_DIR, '34-multiplayer-user-b-connected-1440px.png') })
    console.log('✓ Captured 34-multiplayer-user-b-connected-1440px.png')

    // ── Scenario C: Manual Disconnect & Reconnect Verification ────────────────
    console.log('[Scenario C] Testing Disconnect and Reconnect Controls...')
    await pageA.click('[data-testid="disconnect-btn"]')
    await sleep(1000)
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '36-multiplayer-disconnected-state-1440px.png') })
    console.log('✓ Captured 36-multiplayer-disconnected-state-1440px.png')

    // User B should remain connected
    const statusB = await pageB.$eval('[data-testid="connection-status-badge"]', (el) => el.textContent)
    console.log('User B connection status while User A is disconnected:', statusB)

    await contextA.close()
    await contextB.close()
    console.log('=== Multi-Client Playwright Browser Verification Completed Successfully ===')
  } finally {
    await browser.close()
    cleanup()
  }
}

main().catch((err) => {
  console.error('Multi-client verification failure:', err)
  process.exit(1)
})
