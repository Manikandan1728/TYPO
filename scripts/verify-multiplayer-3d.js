import { chromium } from '@playwright/test'
import { spawn } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'
import http from 'http'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const DIST_DIR = path.join(ROOT_DIR, 'dist')
const SCREENSHOTS_DIR = path.join(ROOT_DIR, 'screenshots')

if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true })
}

function startStaticServer(port = 4173) {
  const mimeTypes = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
  }

  const server = http.createServer((req, res) => {
    // Proxy /api and /socket.io requests to backend on port 3001
    if (req.url.startsWith('/api/') || req.url.startsWith('/socket.io/')) {
      const proxyReq = http.request(
        {
          host: '127.0.0.1',
          port: 3001,
          path: req.url,
          method: req.method,
          headers: req.headers,
        },
        (proxyRes) => {
          res.writeHead(proxyRes.statusCode, proxyRes.headers)
          proxyRes.pipe(res, { end: true })
        },
      )
      proxyReq.on('error', (err) => {
        res.writeHead(502)
        res.end('Bad gateway: ' + err.message)
      })
      req.pipe(proxyReq, { end: true })
      return
    }

    let filePath = path.join(DIST_DIR, req.url.split('?')[0])
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, 'index.html')
    }

    const ext = path.extname(filePath)
    const contentType = mimeTypes[ext] || 'application/octet-stream'

    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(500)
        res.end('Error loading ' + req.url)
      } else {
        res.writeHead(200, { 'Content-Type': contentType })
        res.end(content, 'utf-8')
      }
    })
  })

  server.on('upgrade', (req, socket, _head) => {
    if (req.url.startsWith('/socket.io/')) {
      const proxyReq = http.request({
        host: '127.0.0.1',
        port: 3001,
        path: req.url,
        method: req.method,
        headers: req.headers,
      })

      proxyReq.on('upgrade', (proxyRes, proxySocket, _proxyHead) => {
        let rawHeaders = ''
        for (const [key, val] of Object.entries(proxyRes.headers)) {
          if (Array.isArray(val)) {
            for (const v of val) rawHeaders += `${key}: ${v}\r\n`
          } else {
            rawHeaders += `${key}: ${val}\r\n`
          }
        }
        socket.write(`HTTP/${proxyRes.httpVersion} 101 Switching Protocols\r\n${rawHeaders}\r\n`)
        proxySocket.pipe(socket)
        socket.pipe(proxySocket)
      })

      proxyReq.on('error', () => {
        socket.destroy()
      })

      proxyReq.end()
    }
  })

  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      resolve(server)
    })
  })
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitForServer(url, maxAttempts = 80) {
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
  console.log('--- Starting Phase 6.4 Multi-Client 3D Race Verification ---')

  // 1. Spawn backend server in memory mode for local preview verification
  console.log('Spawning Wordpace Backend Server (port 3001)...')
  const backend = spawn('npm.cmd', ['run', 'dev'], {
    cwd: path.join(ROOT_DIR, 'server'),
    shell: true,
    stdio: 'inherit',
    env: {
      ...process.env,
      STORAGE_ENGINE: 'memory',
      ALLOW_IN_MEMORY_DB: 'true',
      NODE_ENV: 'development',
    },
  })

  // 2. Start Static Preview Server in process with reverse proxy
  console.log('Starting static preview server with WebSocket proxy (port 4173)...')
  const staticServer = await startStaticServer(4173)

  const cleanup = () => {
    console.log('Terminating background servers...')
    try {
      backend.kill('SIGTERM')
      staticServer.close()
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

    const browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader'],
    })

    const timestamp = Date.now().toString().slice(-5)
    const userA = { email: `driver3dA_${timestamp}@wordpace.test`, username: `driver3dA_${timestamp}`, name: 'Apex Pilot', pass: 'GrandPrix2026!Fast' }
    const userB = { email: `driver3dB_${timestamp}@wordpace.test`, username: `driver3dB_${timestamp}`, name: 'Phantom Ghost', pass: 'GrandPrix2026!Fast' }
    const userC = { email: `driver3dC_${timestamp}@wordpace.test`, username: `driver3dC_${timestamp}`, name: 'Vortex Surge', pass: 'GrandPrix2026!Fast' }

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

    // ── Driver Alpha (Host) ────────────────────────────────────────────────────
    console.log('Registering Driver Alpha (Host)...')
    const ctxA = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pageA = await ctxA.newPage()
    await registerUser(pageA, userA)

    console.log('Host creating Grand Prix 3D room...')
    await pageA.goto('http://127.0.0.1:4173/multiplayer')
    await pageA.waitForSelector('[data-testid="create-room-btn"]', { timeout: 10000 })
    await pageA.click('[data-testid="create-room-btn"]')
    await pageA.waitForSelector('[data-testid="create-room-modal"]')
    await pageA.fill('[data-testid="room-name-input"]', 'Worldpace 3D Grand Prix')
    await pageA.click('[data-testid="confirm-create-room-btn"]')

    await pageA.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 10000 })
    const roomCodeEl = await pageA.waitForSelector('[data-testid="room-code-display"]')
    const roomCode = (await roomCodeEl.textContent()).trim()
    console.log(`✓ Room created with code: ${roomCode}`)

    // ── Driver Beta ────────────────────────────────────────────────────────────
    console.log('Registering Driver Beta...')
    const ctxB = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pageB = await ctxB.newPage()
    await registerUser(pageB, userB)

    console.log('Driver Beta joining room...')
    await pageB.goto('http://127.0.0.1:4173/multiplayer')
    await pageB.waitForSelector('[data-testid="join-room-btn"]:not([disabled])', { timeout: 15000 })
    await pageB.click('[data-testid="join-room-btn"]')
    await pageB.waitForSelector('[data-testid="join-room-modal"]')
    await pageB.fill('[data-testid="join-room-code-input"]', roomCode)
    await pageB.click('[data-testid="confirm-join-room-btn"]')
    await pageB.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 10000 })

    // Select different livery for Driver Beta ('phantom-r')
    await pageB.click('[data-testid="vehicle-option-phantom-r"]')
    await sleep(400)

    // ── Driver Gamma ───────────────────────────────────────────────────────────
    console.log('Registering Driver Gamma...')
    const ctxC = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pageC = await ctxC.newPage()
    await registerUser(pageC, userC)

    console.log('Driver Gamma joining room...')
    await pageC.goto('http://127.0.0.1:4173/multiplayer')
    await pageC.waitForSelector('[data-testid="join-room-btn"]:not([disabled])', { timeout: 15000 })
    await pageC.click('[data-testid="join-room-btn"]')
    await pageC.waitForSelector('[data-testid="join-room-modal"]')
    await pageC.fill('[data-testid="join-room-code-input"]', roomCode)
    await pageC.click('[data-testid="confirm-join-room-btn"]')
    await pageC.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 10000 })

    // Select different livery for Driver Gamma ('vortex-turbo')
    await pageC.click('[data-testid="vehicle-option-vortex-turbo"]')
    await sleep(400)

    // Ready up all drivers
    console.log('Readying all drivers...')
    await pageA.click('[data-testid="ready-toggle-btn"]')
    await sleep(400)
    await pageB.click('[data-testid="ready-toggle-btn"]')
    await sleep(400)
    await pageC.click('[data-testid="ready-toggle-btn"]')
    await sleep(1000)

    // Launch race
    console.log('Host launching 3D race...')
    await pageA.bringToFront()
    await pageA.click('[data-testid="start-race-btn"]')

    // Screenshot 59: 3D Starting Grid
    await pageA.waitForSelector('[data-testid="multiplayer-race-renderer-3d"]', { timeout: 10000 })
    await sleep(500)
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '59-multiplayer-3d-starting-grid.png'), fullPage: true })
    console.log('✓ Captured 59-multiplayer-3d-starting-grid.png')

    // Screenshot 60: 3D Countdown
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '60-multiplayer-3d-countdown.png'), fullPage: true })
    console.log('✓ Captured 60-multiplayer-3d-countdown.png')

    // Wait for countdown completion
    console.log('Waiting for green flag...')
    await pageA.waitForSelector('[data-testid="race-countdown-overlay"]', { state: 'detached', timeout: 8000 })
    console.log('✓ Countdown complete. Racing live in 3D!')

    // Read full passage text from passage-display
    await sleep(600)
    const passageTextElem = await pageA.waitForSelector('[data-testid="passage-display"]')
    const fullText = (await passageTextElem.innerText()).replace(/␣/g, ' ')
    console.log(`Passage length: ${fullText.length} characters`)

    // Screenshot 61: Active 3D Race
    await pageA.bringToFront()
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '61-multiplayer-3d-active-race.png'), fullPage: true })
    console.log('✓ Captured 61-multiplayer-3d-active-race.png')

    // Test camera perspectives
    console.log('Testing Camera perspectives...')
    // Screenshot 62: Chase camera
    await pageA.click('[data-testid="camera-btn-chase"]')
    await sleep(500)
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '62-multiplayer-3d-chase-camera.png'), fullPage: true })
    console.log('✓ Captured 62-multiplayer-3d-chase-camera.png')

    // Screenshot 63: Cockpit/Isometric
    await pageA.click('[data-testid="camera-btn-isometric"]')
    await sleep(500)
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '63-multiplayer-3d-cockpit-camera.png'), fullPage: true })
    console.log('✓ Captured 63-multiplayer-3d-cockpit-camera.png')

    // Screenshot 64: Cinematic
    await pageA.click('[data-testid="camera-btn-cinematic"]')
    await sleep(500)
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '64-multiplayer-3d-cinematic-camera.png'), fullPage: true })
    console.log('✓ Captured 64-multiplayer-3d-cinematic-camera.png')

    // Screenshot 65: Overhead
    await pageA.click('[data-testid="camera-btn-overhead"]')
    await sleep(500)
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '65-multiplayer-3d-overhead-camera.png'), fullPage: true })
    console.log('✓ Captured 65-multiplayer-3d-overhead-camera.png')

    // Return to Chase camera
    await pageA.click('[data-testid="camera-btn-chase"]')
    await sleep(400)

    // Helper to dynamically type and finish passage for any player based on active DOM cursor
    async function completePassage(page, name) {
      console.log(`Completing passage dynamically on ${name}...`)
      await page.bringToFront()
      await page.click('[data-testid="multiplayer-typing-panel"]')
      const startTime = Date.now()
      let consecutiveNulls = 0

      while (Date.now() - startTime < 35000) {
        const info = await page.evaluate(() => {
          const panel = document.querySelector('[data-testid="multiplayer-typing-panel"]')
          const text = panel ? panel.innerText : ''
          if (text.includes('🏁') || text.includes('Passage Complete') || !panel) {
            return { done: true }
          }
          const isBlocked = !!document.querySelector('[data-testid="strict-error-banner"]')
          const cursorEl = document.querySelector('[data-testid="active-cursor-char"]')
          return { done: false, isBlocked, char: cursorEl ? cursorEl.textContent : null }
        })

        if (info.done) {
          console.log(`✓ ${name} completed passage cleanly.`)
          break
        }

        if (info.isBlocked) {
          await page.keyboard.press('Backspace')
          await sleep(25)
          continue
        }

        if (!info.char) {
          consecutiveNulls++
          if (consecutiveNulls > 10) {
            console.log(`[${name}] 10 consecutive null chars, checking finish state...`)
            break
          }
          await sleep(40)
          continue
        }

        consecutiveNulls = 0
        const key = info.char === '␣' ? ' ' : info.char
        await page.keyboard.press(key)
        await sleep(15)
      }
      await sleep(600)
      console.log(`✓ ${name} finished typing routine.`)
    }

    // Type first 25 characters on Player A to produce motion and exhaust effects
    console.log('Typing on Player A to trigger acceleration & exhaust...')
    await pageA.click('[data-testid="multiplayer-typing-panel"]')
    for (let step = 0; step < 25; step++) {
      const charInfo = await pageA.evaluate(() => {
        const cursorEl = document.querySelector('[data-testid="active-cursor-char"]')
        return cursorEl ? cursorEl.textContent : null
      })
      if (!charInfo) break
      const key = charInfo === '␣' ? ' ' : charInfo
      await pageA.keyboard.press(key)
      await sleep(20)
    }
    await sleep(600)

    // Screenshot 66: Exhaust effects
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '66-multiplayer-3d-exhaust-effects.png'), fullPage: true })
    console.log('✓ Captured 66-multiplayer-3d-exhaust-effects.png')

    // Player B strict mistake braking
    console.log('Testing strict error barrier on Player B...')
    await pageB.bringToFront()
    await pageB.click('[data-testid="multiplayer-typing-panel"]')
    await pageB.keyboard.press('Z') // Mistake
    await sleep(500)

    // Screenshot 67: Strict Error Braking
    await pageB.screenshot({ path: path.join(SCREENSHOTS_DIR, '67-multiplayer-3d-error-braking.png'), fullPage: true })
    console.log('✓ Captured 67-multiplayer-3d-error-braking.png')

    // Clear error on Player B
    await pageB.keyboard.press('Backspace')
    await sleep(400)

    // Test Graphics Settings Popover
    console.log('Testing graphics presets popup...')
    await pageA.bringToFront()
    await pageA.click('[data-testid="graphics-settings-btn"]')
    await sleep(400)
    // Screenshot 70: Graphics Settings
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '70-multiplayer-3d-graphics-settings.png'), fullPage: true })
    console.log('✓ Captured 70-multiplayer-3d-graphics-settings.png')
    await pageA.click('[data-testid="preset-btn-high"]')
    await sleep(300)

    // Test 2D Fallback Switching
    console.log('Testing seamless 2D fallback switch...')
    await pageA.click('[data-testid="switch-to-2d-btn"]')
    await sleep(500)
    // Screenshot 71: 2D Fallback
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '71-multiplayer-2d-fallback.png'), fullPage: true })
    console.log('✓ Captured 71-multiplayer-2d-fallback.png')
    await pageA.click('[data-testid="switch-to-3d-btn"]')
    await sleep(500)

    // Complete passage on Player A
    await completePassage(pageA, 'Driver Alpha')
    await sleep(1000)

    // Screenshot 68: Finish line completion
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '68-multiplayer-3d-finish-line.png'), fullPage: true })
    console.log('✓ Captured 68-multiplayer-3d-finish-line.png')

    // Complete passage on Player B
    await completePassage(pageB, 'Driver Beta')
    await sleep(1000)

    // Complete passage on Driver Gamma
    await completePassage(pageC, 'Driver Gamma')
    await sleep(3000)

    const panelA = await pageA.evaluate(() => document.querySelector('[data-testid="multiplayer-typing-panel"]')?.innerText)
    const panelB = await pageB.evaluate(() => document.querySelector('[data-testid="multiplayer-typing-panel"]')?.innerText)
    const panelC = await pageC.evaluate(() => document.querySelector('[data-testid="multiplayer-typing-panel"]')?.innerText)
    console.log('Panel A summary:', panelA?.split('\n').filter(Boolean).slice(0, 3))
    console.log('Panel B summary:', panelB?.split('\n').filter(Boolean).slice(0, 3))
    console.log('Panel C summary:', panelC?.split('\n').filter(Boolean).slice(0, 3))

    const raceState = await pageA.evaluate(() => {
      const el = document.querySelector('[data-testid="multiplayer-race-results"]')
      const panel = document.querySelector('[data-testid="multiplayer-typing-panel"]')
      return { hasResults: !!el, hasPanel: !!panel }
    })
    console.log('Page A evaluation state:', raceState)

    // Screenshot 69: Victory Standings Results
    await pageA.bringToFront()
    await pageA.waitForSelector('[data-testid="multiplayer-race-results"]', { timeout: 20000 })
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '69-multiplayer-3d-victory-results.png'), fullPage: true })
    console.log('✓ Captured 69-multiplayer-3d-victory-results.png')

    // Responsive views: Tablet (768px) and Mobile (390px)
    console.log('Capturing responsive viewports...')
    await pageB.setViewportSize({ width: 768, height: 1024 })
    await sleep(500)
    await pageB.screenshot({ path: path.join(SCREENSHOTS_DIR, '72-multiplayer-3d-tablet.png'), fullPage: true })
    console.log('✓ Captured 72-multiplayer-3d-tablet.png')

    await pageC.setViewportSize({ width: 390, height: 844 })
    await sleep(500)
    await pageC.screenshot({ path: path.join(SCREENSHOTS_DIR, '73-multiplayer-3d-mobile.png'), fullPage: true })
    console.log('✓ Captured 73-multiplayer-3d-mobile.png')

    console.log('=== Phase 6.4 3D Multi-Client Verification Succeeded! ===')
    await browser.close()
    cleanup()
    process.exit(0)
  } catch (err) {
    console.error('Phase 6.4 verification failed:', err)
    cleanup()
    process.exit(1)
  }
}

main()
