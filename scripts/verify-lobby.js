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
  console.log('--- Starting Phase 6.2 Multi-Client Playwright Browser Verification ---')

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

  try {
    const backendReady = await waitForServer('http://127.0.0.1:3001/api/v1/health/live')
    if (!backendReady) throw new Error('Backend failed to respond on 3001')
    console.log('✓ Backend ready.')

    const previewReady = await waitForServer('http://127.0.0.1:4173')
    if (!previewReady) throw new Error('Vite preview failed to respond on 4173')
    console.log('✓ Frontend preview ready.')

    const browser = await chromium.launch({ channel: 'chrome', headless: true })

    const timestamp = Date.now().toString().slice(-5)
    const userA = { email: `host_a_${timestamp}@wordpace.test`, username: `host_a_${timestamp}`, name: 'Driver Alpha', pass: 'GrandPrix2026!Fast' }
    const userB = { email: `racer_b_${timestamp}@wordpace.test`, username: `racer_b_${timestamp}`, name: 'Driver Beta', pass: 'GrandPrix2026!Fast' }
    const userC = { email: `racer_c_${timestamp}@wordpace.test`, username: `racer_c_${timestamp}`, name: 'Driver Gamma', pass: 'GrandPrix2026!Fast' }

    // Helper to register user
    async function registerUser(page, user) {
      await page.goto('http://127.0.0.1:4173/register')
      await page.waitForSelector('#reg-email')
      await page.fill('#reg-email', user.email)
      await page.fill('#reg-username', user.username)
      await page.fill('#reg-name', user.name)
      await page.fill('#reg-password', user.pass)
      await page.click('button[type="submit"]')
      await page.waitForURL('**/dashboard', { timeout: 15000 })
    }

    // ── Context A: Host ────────────────────────────────────────────────────────
    console.log('Registering Driver A (Host)...')
    const ctxA = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pageA = await ctxA.newPage()
    await registerUser(pageA, userA)

    console.log('Navigating Host to /multiplayer...')
    await pageA.goto('http://127.0.0.1:4173/multiplayer')
    await pageA.waitForSelector('[data-testid="create-room-btn"]', { timeout: 10000 })
    await sleep(1000)

    // Screenshot 37: Multiplayer Home / Hub
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '37-multiplayer-home-1440px.png'), fullPage: true })
    console.log('✓ Captured 37-multiplayer-home-1440px.png')

    // Open Create Room Dialog
    await pageA.click('[data-testid="create-room-btn"]')
    await pageA.waitForSelector('[data-testid="create-room-modal"]')
    await pageA.fill('[data-testid="room-name-input"]', 'Apex Championship')
    await sleep(500)

    // Screenshot 38: Create Room Dialog
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '38-create-room-dialog-1440px.png'), fullPage: true })
    console.log('✓ Captured 38-create-room-dialog-1440px.png')

    // Submit Create Room
    await pageA.click('[data-testid="confirm-create-room-btn"]')
    await pageA.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 10000 })
    await sleep(1000)

    // Read room code
    const roomCodeElement = await pageA.waitForSelector('[data-testid="room-code-display"]')
    const roomCode = (await roomCodeElement.innerText()).trim()
    console.log(`✓ Room created with code: ${roomCode}`)

    // Screenshot 40: Lobby Host view
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '40-lobby-host-1440px.png'), fullPage: true })
    console.log('✓ Captured 40-lobby-host-1440px.png')

    // ── Context B: Member (Joins via Code) ──────────────────────────────────────
    console.log('Registering Driver B...')
    const ctxB = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pageB = await ctxB.newPage()
    await registerUser(pageB, userB)

    console.log('Navigating Driver B to /multiplayer...')
    await pageB.goto('http://127.0.0.1:4173/multiplayer')
    await pageB.waitForSelector('[data-testid="join-room-btn"]', { timeout: 10000 })
    await pageB.click('[data-testid="join-room-btn"]')
    await pageB.waitForSelector('[data-testid="join-room-modal"]')
    await sleep(500)

    // Screenshot 39: Join Room Dialog
    await pageB.screenshot({ path: path.join(SCREENSHOTS_DIR, '39-join-room-dialog-1440px.png'), fullPage: true })
    console.log('✓ Captured 39-join-room-dialog-1440px.png')

    // Enter room code and join
    await pageB.fill('[data-testid="join-room-code-input"]', roomCode)
    await pageB.click('[data-testid="confirm-join-room-btn"]')
    await pageB.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 10000 })
    await sleep(1000)

    // Select vehicle livery Phantom R for Driver B
    await pageB.click('[data-testid="vehicle-option-phantom-r"]')
    await sleep(500)

    // Screenshot 41: Lobby Member view
    await pageB.screenshot({ path: path.join(SCREENSHOTS_DIR, '41-lobby-member-1440px.png'), fullPage: true })
    console.log('✓ Captured 41-lobby-member-1440px.png')

    // ── Context C: Member (Joins via Invitation Link ?join=CODE) ───────────────
    console.log('Registering Driver C...')
    const ctxC = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pageC = await ctxC.newPage()
    await registerUser(pageC, userC)

    console.log('Opening invite link for Driver C: /multiplayer?join=' + roomCode)
    await pageC.goto(`http://127.0.0.1:4173/multiplayer?join=${roomCode}`)
    await pageC.waitForSelector('[data-testid="join-room-modal"]', { timeout: 10000 })
    await sleep(500)
    // Modal automatically opens with pre-filled code, confirm join
    await pageC.click('[data-testid="confirm-join-room-btn"]')
    await pageC.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 10000 })
    await sleep(1000)

    // Screenshot 42: Lobby with 3 players
    await pageA.bringToFront()
    await sleep(500)
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '42-lobby-three-players-1440px.png'), fullPage: true })
    console.log('✓ Captured 42-lobby-three-players-1440px.png')

    // ── All Ready State Transition ─────────────────────────────────────────────
    console.log('Setting all drivers to Ready status...')
    await pageA.click('[data-testid="ready-toggle-btn"]')
    await sleep(400)
    await pageB.click('[data-testid="ready-toggle-btn"]')
    await sleep(400)
    await pageC.click('[data-testid="ready-toggle-btn"]')
    await sleep(1000)

    // Screenshot 43: Lobby All Ready state
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '43-lobby-all-ready-1440px.png'), fullPage: true })
    console.log('✓ Captured 43-lobby-all-ready-1440px.png')

    // ── Reconnecting State Verification ────────────────────────────────────────
    console.log('Testing temporary disconnect on Driver B...')
    await pageB.click('[data-testid="disconnect-btn"]')
    await sleep(1000)

    // Screenshot 44: Host observes Driver B reconnecting
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '44-lobby-reconnecting-1440px.png'), fullPage: true })
    console.log('✓ Captured 44-lobby-reconnecting-1440px.png')

    // Driver B reconnects
    await pageB.click('[data-testid="reconnect-btn"]')
    await sleep(1200)

    // ── Host Migration ─────────────────────────────────────────────────────────
    console.log('Host A leaves paddock to verify Host Migration to Driver B...')
    await pageA.click('[data-testid="leave-room-btn"]')
    await sleep(1500)

    // Screenshot 45: Driver B is now the Host
    await pageB.screenshot({ path: path.join(SCREENSHOTS_DIR, '45-lobby-host-migration-1440px.png'), fullPage: true })
    console.log('✓ Captured 45-lobby-host-migration-1440px.png')

    // ── Responsive Viewports ───────────────────────────────────────────────────
    console.log('Capturing responsive viewports...')
    await pageB.setViewportSize({ width: 768, height: 1024 })
    await sleep(500)
    await pageB.screenshot({ path: path.join(SCREENSHOTS_DIR, '46-lobby-tablet-768px.png'), fullPage: true })
    console.log('✓ Captured 46-lobby-tablet-768px.png')

    await pageB.setViewportSize({ width: 390, height: 844 })
    await sleep(500)
    await pageB.screenshot({ path: path.join(SCREENSHOTS_DIR, '47-lobby-mobile-390px.png'), fullPage: true })
    console.log('✓ Captured 47-lobby-mobile-390px.png')

    console.log('Closing browser contexts...')
    await browser.close()
    console.log('=== Playwright Verification Completed Successfully ===')
  } finally {
    cleanup()
  }
}

main().catch((err) => {
  console.error('Playwright verification failed:', err)
  process.exit(1)
})
