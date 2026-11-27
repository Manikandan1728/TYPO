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
    // Proxy /api requests to backend on port 3001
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
    } catch (err) {
      if (i % 10 === 0) {
        console.log(`Waiting for ${url} (attempt ${i + 1}/${maxAttempts}):`, err.message)
      }
    }
    await sleep(500)
  }
  return false
}

async function main() {
  console.log('--- Starting Phase 6.3 Multi-Client Race Verification ---')

  // 1. Spawn backend server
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

  // 2. Start Static Preview Server in process
  console.log('Starting static preview server (port 4173)...')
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

    const browser = await chromium.launch({ channel: 'chrome', headless: true })

    const timestamp = Date.now().toString().slice(-5)
    const userA = { email: `racerA_${timestamp}@wordpace.test`, username: `racerA_${timestamp}`, name: 'Racer Alpha', pass: 'GrandPrix2026!Fast' }
    const userB = { email: `racerB_${timestamp}@wordpace.test`, username: `racerB_${timestamp}`, name: 'Racer Beta', pass: 'GrandPrix2026!Fast' }
    const userC = { email: `racerC_${timestamp}@wordpace.test`, username: `racerC_${timestamp}`, name: 'Racer Gamma', pass: 'GrandPrix2026!Fast' }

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

    console.log('Host creating room...')
    await pageA.goto('http://127.0.0.1:4173/multiplayer')
    await pageA.waitForSelector('[data-testid="create-room-btn"]', { timeout: 10000 })
    await pageA.click('[data-testid="create-room-btn"]')
    await pageA.waitForSelector('[data-testid="create-room-modal"]')
    await pageA.fill('[data-testid="room-name-input"]', 'World Championship')
    await pageA.click('[data-testid="confirm-create-room-btn"]')
    await pageA.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 10000 })

    const roomCodeElement = await pageA.waitForSelector('[data-testid="room-code-display"]')
    const roomCode = (await roomCodeElement.innerText()).trim()
    console.log(`✓ Room created with code: ${roomCode}`)

    // ── Driver Beta ────────────────────────────────────────────────────────────
    console.log('Registering Driver Beta...')
    const ctxB = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pageB = await ctxB.newPage()
    await registerUser(pageB, userB)
    await pageB.goto('http://127.0.0.1:4173/multiplayer')
    await pageB.waitForSelector('[data-testid="join-room-btn"]', { timeout: 10000 })
    await pageB.click('[data-testid="join-room-btn"]')
    await pageB.waitForSelector('[data-testid="join-room-modal"]')
    await pageB.fill('[data-testid="join-room-code-input"]', roomCode)
    await pageB.click('[data-testid="confirm-join-room-btn"]')
    await pageB.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 10000 })
    await pageB.click('[data-testid="vehicle-option-phantom-r"]')

    // ── Driver Gamma ───────────────────────────────────────────────────────────
    console.log('Registering Driver Gamma...')
    const ctxC = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pageC = await ctxC.newPage()
    await registerUser(pageC, userC)
    await pageC.goto(`http://127.0.0.1:4173/multiplayer?join=${roomCode}`)
    await pageC.waitForSelector('[data-testid="join-room-modal"]', { timeout: 10000 })
    await pageC.click('[data-testid="confirm-join-room-btn"]')
    await pageC.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 10000 })

    // Ready up all drivers
    console.log('Readying all drivers...')
    await pageA.click('[data-testid="ready-toggle-btn"]')
    await sleep(400)
    await pageB.click('[data-testid="ready-toggle-btn"]')
    await sleep(400)
    await pageC.click('[data-testid="ready-toggle-btn"]')
    await sleep(1000)

    // Screenshot 48: Lobby Start Race Control
    await pageA.bringToFront()
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '48-lobby-start-race-1440px.png'), fullPage: true })
    console.log('✓ Captured 48-lobby-start-race-1440px.png')

    // Host launches race
    console.log('Host launching race...')
    await pageA.click('[data-testid="start-race-btn"]')
    await pageA.waitForSelector('[data-testid="race-countdown-overlay"]', { timeout: 5000 })

    // Screenshot 49: Synchronized Countdown
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '49-multiplayer-countdown-1440px.png'), fullPage: true })
    console.log('✓ Captured 49-multiplayer-countdown-1440px.png')

    // Wait for official countdown (3.2 seconds)
    await sleep(3500)
    await pageA.waitForSelector('[data-testid="multiplayer-typing-panel"]')
    console.log('✓ Countdown complete. Racing live!')

    // Read passage text from DOM
    const passageTextElem = await pageA.waitForSelector('[data-testid="passage-display"]')
    const fullText = (await passageTextElem.innerText()).replace(/␣/g, ' ')
    console.log(`Passage length: ${fullText.length} characters`)

    // Type first 25 characters on Player A
    console.log('Typing on Player A...')
    for (let i = 0; i < Math.min(25, fullText.length); i++) {
      await pageA.keyboard.press(fullText[i])
      await sleep(20)
    }
    await sleep(500)

    // Screenshot 50: Active race & track visualization
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '50-multiplayer-active-race-1440px.png'), fullPage: true })
    console.log('✓ Captured 50-multiplayer-active-race-1440px.png')

    // Screenshot 51: Live Standings
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '51-multiplayer-live-standings-1440px.png'), fullPage: true })
    console.log('✓ Captured 51-multiplayer-live-standings-1440px.png')

    // On Player B: Type incorrect character to trigger strict error barrier
    console.log('Testing strict error barrier on Player B...')
    await pageB.bringToFront()
    await pageB.keyboard.press('Z') // Incorrect key
    await sleep(400)
    // Screenshot 52: Strict Error Barrier
    await pageB.screenshot({ path: path.join(SCREENSHOTS_DIR, '52-multiplayer-strict-error-1440px.png'), fullPage: true })
    console.log('✓ Captured 52-multiplayer-strict-error-1440px.png')

    // Clear error with Backspace
    await pageB.keyboard.press('Backspace')
    await sleep(300)

    // Player C temporary disconnect & reconnect
    console.log('Testing temporary disconnect on Player C...')
    await pageC.bringToFront()
    await pageC.click('[data-testid="disconnect-btn"]')
    await sleep(1000)

    // Screenshot 55: Reconnecting status
    await pageA.bringToFront()
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '55-multiplayer-reconnecting-1440px.png'), fullPage: true })
    console.log('✓ Captured 55-multiplayer-reconnecting-1440px.png')

    await pageC.click('[data-testid="reconnect-btn"]')
    await sleep(1000)

    // Complete passage on Player A
    console.log('Completing passage on Player A...')
    await pageA.bringToFront()
    await pageA.click('[data-testid="multiplayer-typing-panel"]')
    for (let i = 25; i < fullText.length; i++) {
      await pageA.keyboard.press(fullText[i])
      await sleep(10)
    }
    await sleep(1000)

    // Screenshot 53: Player A Finished
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '53-multiplayer-player-finished-1440px.png'), fullPage: true })
    console.log('✓ Captured 53-multiplayer-player-finished-1440px.png')

    // Complete passage on Player B
    console.log('Completing passage on Player B...')
    await pageB.bringToFront()
    await pageB.click('[data-testid="multiplayer-typing-panel"]')
    for (let i = 0; i < fullText.length; i++) {
      await pageB.keyboard.press(fullText[i])
      await sleep(10)
    }
    await sleep(1000)

    // Complete passage on Player C
    console.log('Completing passage on Player C...')
    await pageC.bringToFront()
    await pageC.click('[data-testid="multiplayer-typing-panel"]')
    for (let i = 0; i < fullText.length; i++) {
      await pageC.keyboard.press(fullText[i])
      await sleep(10)
    }
    await sleep(3000)

    // Log snapshot from pageA evaluate
    const raceState = await pageA.evaluate(() => {
      const el = document.querySelector('[data-testid="multiplayer-race-results"]')
      const panel = document.querySelector('[data-testid="multiplayer-typing-panel"]')
      return { hasResults: !!el, hasPanel: !!panel }
    })
    console.log('Page A evaluation state:', raceState)

    // Screenshot 54: Final Standings Results
    await pageA.bringToFront()
    await pageA.waitForSelector('[data-testid="multiplayer-race-results"]', { timeout: 20000 })
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '54-multiplayer-final-results-1440px.png'), fullPage: true })
    console.log('✓ Captured 54-multiplayer-final-results-1440px.png')

    // Rematch return to lobby
    console.log('Testing Return to Lobby for rematch...')
    await pageA.click('[data-testid="return-to-lobby-btn"]')
    await pageA.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 10000 })
    await sleep(1000)

    // Screenshot 56: Rematch Lobby
    await pageA.screenshot({ path: path.join(SCREENSHOTS_DIR, '56-multiplayer-rematch-lobby-1440px.png'), fullPage: true })
    console.log('✓ Captured 56-multiplayer-rematch-lobby-1440px.png')

    // Responsive views of active race UI
    console.log('Capturing responsive viewports...')
    await pageB.setViewportSize({ width: 768, height: 1024 })
    await sleep(500)
    await pageB.screenshot({ path: path.join(SCREENSHOTS_DIR, '57-multiplayer-race-tablet-768px.png'), fullPage: true })
    console.log('✓ Captured 57-multiplayer-race-tablet-768px.png')

    await pageB.setViewportSize({ width: 390, height: 844 })
    await sleep(500)
    await pageB.screenshot({ path: path.join(SCREENSHOTS_DIR, '58-multiplayer-race-mobile-390px.png'), fullPage: true })
    console.log('✓ Captured 58-multiplayer-race-mobile-390px.png')

    console.log('Closing browser contexts...')
    await browser.close()
    console.log('=== Phase 6.3 Multi-Client Verification Succeeded! ===')
  } finally {
    cleanup()
  }
}

main().catch((err) => {
  console.error('Phase 6.3 verification failed:', err)
  process.exit(1)
})
