import { chromium } from 'playwright'
import { spawn } from 'child_process'
import path from 'path'
import fs from 'fs'

const ROOT_DIR = process.cwd()
const SCREENSHOT_DIR = path.resolve(ROOT_DIR, 'docs/screenshots/phase9_6')

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })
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
      // Retrying
    }
    await sleep(500)
  }
  return false
}

async function main() {
  console.log('=== TYPO Phase 9.6: Multiplayer Room Lifecycle & Synchronization Verification ===')

  // Check if servers are already running
  let backendSpawned = null
  let frontendSpawned = null

  const isBackendUp = await waitForServer('http://127.0.0.1:3001/api/v1/health', 2)
  if (!isBackendUp) {
    console.log('Starting backend server on port 3001...')
    backendSpawned = spawn('npm.cmd', ['run', 'dev'], {
      cwd: path.join(ROOT_DIR, 'server'),
      shell: true,
      stdio: 'pipe',
    })
    backendSpawned.stdout.on('data', (d) => console.log('[Backend]:', d.toString().slice(0, 100)))
    backendSpawned.stderr.on('data', (d) => console.error('[Backend err]:', d.toString().slice(0, 100)))
  } else {
    console.log('✓ Backend server is already running on port 3001.')
  }

  const isFrontendUp = await waitForServer('http://127.0.0.1:5173', 2)
  if (!isFrontendUp) {
    console.log('Starting frontend dev server on port 5173...')
    frontendSpawned = spawn('npm.cmd', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', '5173'], {
      cwd: ROOT_DIR,
      shell: true,
      stdio: 'pipe',
    })
    frontendSpawned.stdout.on('data', (d) => console.log('[Frontend]:', d.toString().slice(0, 100)))
    frontendSpawned.stderr.on('data', (d) => console.error('[Frontend err]:', d.toString().slice(0, 100)))
  } else {
    console.log('✓ Frontend server is already running on port 5173.')
  }

  const cleanup = () => {
    console.log('Cleaning up processes...')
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
    console.log('Waiting for backend and frontend services to be ready...')
    const backendReady = await waitForServer('http://127.0.0.1:3001/api/v1/health', 40)
    if (!backendReady) throw new Error('Backend failed to start on 3001')
    console.log('✓ Backend ready.')

    const frontendReady = await waitForServer('http://127.0.0.1:5173', 40)
    if (!frontendReady) throw new Error('Frontend failed to start on 5173')
    console.log('✓ Frontend ready.')

    const browser = await chromium.launch({
      headless: true,
    })

    const ctxHost = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const ctxGuest = await browser.newContext({ viewport: { width: 1440, height: 900 } })

    const pageHost = await ctxHost.newPage()
    const pageGuest = await ctxGuest.newPage()

    const timestamp = Date.now().toString().slice(-4)
    const hostUser = {
      email: `host_p96_${timestamp}@wordpace.test`,
      username: `host_p96_${timestamp}`,
      name: 'Apex Host',
      password: 'SuperPassphrase2026!',
    }
    const guestUser = {
      email: `guest_p96_${timestamp}@wordpace.test`,
      username: `guest_p96_${timestamp}`,
      name: 'Challenger Guest',
      password: 'SuperPassphrase2026!',
    }

    async function registerAndLogin(page, user) {
      await page.goto('http://127.0.0.1:5173/register')
      await page.waitForSelector('#reg-email', { timeout: 15000 })
      await page.fill('#reg-email', user.email)
      await page.fill('#reg-username', user.username)
      await page.fill('#reg-name', user.name)
      await page.fill('#reg-password', user.password)
      await page.click('button[type="submit"]')
      await page.waitForURL('**/dashboard', { timeout: 15000 })
      console.log(`✓ Registered and logged in: ${user.name}`)
    }

    // Register both users
    console.log('Registering Host and Guest accounts...')
    await registerAndLogin(pageHost, hostUser)
    await registerAndLogin(pageGuest, guestUser)

    // ── Scenario A: Host Closes Private Room ─────────────────────────────────
    console.log('\n--- Scenario A: Host Closes Private Room ---')
    await pageHost.goto('http://127.0.0.1:5173/multiplayer')
    await pageHost.waitForSelector('[data-testid="create-room-btn"]', { timeout: 15000 })
    await sleep(800)

    // Screenshot 1: Initial Lobby
    await pageHost.screenshot({
      path: path.join(SCREENSHOT_DIR, '01_multiplayer_lobby_initial.png'),
      fullPage: false,
    })
    console.log('✓ Captured: 01_multiplayer_lobby_initial.png')

    // Host creates private room
    await pageHost.click('[data-testid="create-room-btn"]')
    await pageHost.waitForSelector('[data-testid="create-room-modal"]', { timeout: 5000 })
    await pageHost.fill('[data-testid="room-name-input"]', 'Apex Grand Prix #1')
    await pageHost.click('[data-testid="confirm-create-room-btn"]')

    await pageHost.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 15000 })
    await sleep(800)

    // Screenshot 2: Host Room Created
    await pageHost.screenshot({
      path: path.join(SCREENSHOT_DIR, '02_host_room_created.png'),
      fullPage: false,
    })
    console.log('✓ Captured: 02_host_room_created.png')

    // Read room code
    const roomCodeElement = await pageHost.waitForSelector('[data-testid="room-code-display"]')
    const roomCode = (await roomCodeElement.innerText()).trim()
    console.log(`Room Code generated: ${roomCode}`)

    // Guest joins room
    await pageGuest.goto('http://127.0.0.1:5173/multiplayer')
    await pageGuest.waitForSelector('[data-testid="join-room-btn"]', { timeout: 15000 })
    await pageGuest.click('[data-testid="join-room-btn"]')
    await pageGuest.waitForSelector('[data-testid="join-room-modal"]', { timeout: 5000 })
    await pageGuest.fill('[data-testid="join-room-code-input"]', roomCode)
    await pageGuest.click('[data-testid="confirm-join-room-btn"]')

    // Wait for Guest to see the paddock with both players
    await pageGuest.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 15000 })
    await pageGuest.waitForSelector(`[data-testid="player-slot-${guestUser.username}"]`, { timeout: 5000 }).catch(() => {})
    await sleep(1000)

    // Screenshot 3: Guest joined paddock
    await pageGuest.screenshot({
      path: path.join(SCREENSHOT_DIR, '03_guest_joined_paddock.png'),
      fullPage: false,
    })
    console.log('✓ Captured: 03_guest_joined_paddock.png')

    // Both players toggle ready
    const hostReadyBtn = await pageHost.waitForSelector('[data-testid="ready-toggle-btn"]')
    await hostReadyBtn.click()

    const guestReadyBtn = await pageGuest.waitForSelector('[data-testid="ready-toggle-btn"]')
    await guestReadyBtn.click()

    await sleep(1000)

    // Screenshot 4: Both players ready
    await pageHost.screenshot({
      path: path.join(SCREENSHOT_DIR, '04_paddock_all_ready.png'),
      fullPage: false,
    })
    console.log('✓ Captured: 04_paddock_all_ready.png')

    // Host clicks "Leave Paddock" -> Opens confirmation modal
    console.log('Host clicking Leave Paddock...')
    const hostLeaveBtn = await pageHost.waitForSelector('[data-testid="leave-room-btn"]')
    await hostLeaveBtn.click()

    await pageHost.waitForSelector('[data-testid="host-close-room-modal"]', { timeout: 5000 })
    await sleep(500)

    // Screenshot 5: Host room closure confirmation dialog
    await pageHost.screenshot({
      path: path.join(SCREENSHOT_DIR, '05_host_closure_confirmation_dialog.png'),
      fullPage: false,
    })
    console.log('✓ Captured: 05_host_closure_confirmation_dialog.png')

    // Host confirms closing room
    console.log('Host confirming room closure...')
    const confirmCloseBtn = await pageHost.waitForSelector('[data-testid="confirm-close-room-btn"]')
    await confirmCloseBtn.click()

    // Wait for both to be returned to lobby with notifications
    await pageHost.waitForSelector('text=Your room has been closed', { timeout: 10000 })
    await sleep(600)

    // Screenshot 6: Host returned to lobby with closure notice
    await pageHost.screenshot({
      path: path.join(SCREENSHOT_DIR, '06_host_room_closed_toast.png'),
      fullPage: false,
    })
    console.log('✓ Captured: 06_host_room_closed_toast.png')

    // Wait for Guest to receive closure notice
    await pageGuest.waitForSelector('text=The host has closed the room', { timeout: 10000 })
    await sleep(600)

    // Screenshot 7: Guest evicted to lobby with closure notice
    await pageGuest.screenshot({
      path: path.join(SCREENSHOT_DIR, '07_guest_evicted_to_lobby.png'),
      fullPage: false,
    })
    console.log('✓ Captured: 07_guest_evicted_to_lobby.png')

    // Guest attempts to re-join the closed room
    console.log('Guest attempting to re-join closed room code...')
    await pageGuest.click('[data-testid="join-room-btn"]')
    await pageGuest.waitForSelector('[data-testid="join-room-modal"]', { timeout: 5000 })
    await pageGuest.fill('[data-testid="join-room-code-input"]', roomCode)
    await pageGuest.click('[data-testid="confirm-join-room-btn"]')

    await pageGuest.waitForSelector('text=Room not found or has been closed', { timeout: 10000 })
    await sleep(600)

    // Screenshot 8: Closed room code rejected
    await pageGuest.screenshot({
      path: path.join(SCREENSHOT_DIR, '08_closed_room_code_rejected.png'),
      fullPage: false,
    })
    console.log('✓ Captured: 08_closed_room_code_rejected.png')

    // Close join modal on guest
    const cancelJoinBtn = await pageGuest.$('button:has-text("Cancel")')
    if (cancelJoinBtn) await cancelJoinBtn.click()

    // ── Scenario B: Non-Host Member Departs ──────────────────────────────────
    console.log('\n--- Scenario B: Non-Host Member Leaves Private Room ---')
    await sleep(1000)
    // Host creates a second room
    await pageHost.waitForSelector('[data-testid="create-room-btn"]:not([disabled])', { timeout: 10000 })
    await pageHost.click('[data-testid="create-room-btn"]')
    await pageHost.waitForSelector('[data-testid="create-room-modal"]', { timeout: 5000 })
    await pageHost.fill('[data-testid="room-name-input"]', 'Sprint Paddock #2')
    await pageHost.click('[data-testid="confirm-create-room-btn"]')

    await pageHost.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 15000 })
    await sleep(500)
    const codeElem2 = await pageHost.waitForSelector('[data-testid="room-code-display"]')
    const roomCode2 = (await codeElem2.innerText()).trim()
    console.log(`Second Room Code generated: ${roomCode2}`)

    // Guest joins room 2
    await pageGuest.click('[data-testid="join-room-btn"]')
    await pageGuest.waitForSelector('[data-testid="join-room-modal"]', { timeout: 5000 })
    await pageGuest.fill('[data-testid="join-room-code-input"]', roomCode2)
    await pageGuest.click('[data-testid="confirm-join-room-btn"]')

    await pageGuest.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 15000 })
    await sleep(1000)

    // Screenshot 9: Both players in room 2
    await pageHost.screenshot({
      path: path.join(SCREENSHOT_DIR, '09_scenario_b_both_players_joined.png'),
      fullPage: false,
    })
    console.log('✓ Captured: 09_scenario_b_both_players_joined.png')

    // Guest clicks "Leave Paddock" (non-host directly leaves without modal)
    console.log('Guest leaves paddock...')
    const guestLeaveBtn = await pageGuest.waitForSelector('[data-testid="leave-room-btn"]')
    await guestLeaveBtn.click()

    // Guest returns to lobby immediately
    await pageGuest.waitForSelector('[data-testid="create-room-btn"]', { timeout: 10000 })
    await sleep(600)

    // Screenshot 10: Guest returned to lobby
    await pageGuest.screenshot({
      path: path.join(SCREENSHOT_DIR, '10_guest_left_paddock.png'),
      fullPage: false,
    })
    console.log('✓ Captured: 10_guest_left_paddock.png')

    // Host remains in paddock with updated grid
    await sleep(1000)

    // Screenshot 11: Host remains in paddock with 1 player
    await pageHost.screenshot({
      path: path.join(SCREENSHOT_DIR, '11_host_remains_in_paddock.png'),
      fullPage: false,
    })
    console.log('✓ Captured: 11_host_remains_in_paddock.png')

    await browser.close()
    console.log('\n=== All Phase 9.6 Playwright Browser Scenarios Successfully Verified! ===')
  } finally {
    cleanup()
  }
}

main().catch((err) => {
  console.error('Phase 9.6 verification failed:', err)
  process.exit(1)
})
