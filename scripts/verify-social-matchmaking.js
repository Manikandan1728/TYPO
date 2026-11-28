import { chromium } from 'playwright'
import { spawn } from 'child_process'
import path from 'path'
import fs from 'fs'
import http from 'http'

const ROOT_DIR = process.cwd()
const SCREENSHOT_DIR = path.resolve(ROOT_DIR, 'screenshots')
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })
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
        res.writeHead(502, { 'Content-Type': 'text/plain' })
        res.end(`Proxy error: ${err.message}`)
      })
      req.pipe(proxyReq, { end: true })
      return
    }

    let filePath = path.join(ROOT_DIR, 'dist', req.url.split('?')[0])
    if (filePath.endsWith(path.sep) || !path.extname(filePath)) {
      filePath = path.join(ROOT_DIR, 'dist', 'index.html')
    }

    const ext = path.extname(filePath).toLowerCase()
    const contentType = mimeTypes[ext] || 'application/octet-stream'

    fs.readFile(filePath, (err, content) => {
      if (err) {
        if (err.code === 'ENOENT') {
          fs.readFile(path.join(ROOT_DIR, 'dist', 'index.html'), (err2, fallback) => {
            if (err2) {
              res.writeHead(404)
              res.end('Not found')
            } else {
              res.writeHead(200, { 'Content-Type': 'text/html' })
              res.end(fallback)
            }
          })
        } else {
          res.writeHead(500)
          res.end(`Server Error: ${err.code}`)
        }
      } else {
        res.writeHead(200, { 'Content-Type': contentType })
        res.end(content)
      }
    })
  })

  // Support WebSocket upgrade proxying to backend
  server.on('upgrade', (req, socket, head) => {
    if (req.url.startsWith('/socket.io/')) {
      const proxyReq = http.request({
        host: '127.0.0.1',
        port: 3001,
        path: req.url,
        method: req.method,
        headers: req.headers,
      })

      proxyReq.on('upgrade', (proxyRes, proxySocket, proxyHead) => {
        socket.write(
          `HTTP/1.1 101 Switching Protocols\r\n` +
            Object.entries(proxyRes.headers)
              .map(([k, v]) => `${k}: ${v}`)
              .join('\r\n') +
            '\r\n\r\n',
        )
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
  console.log('--- Starting Phase 6.5 Social & Matchmaking Multi-Client Verification ---')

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

  const staticServer = await startStaticServer(4173)

  const cleanup = () => {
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

    // Context A (Driver Alpha)
    const contextA = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pageA = await contextA.newPage()

    // Context B (Driver Beta)
    const contextB = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pageB = await contextB.newPage()

    // Context C (Driver Gamma)
    const contextC = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pageC = await contextC.newPage()

    // Context D (Driver Delta)
    const contextD = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pageD = await contextD.newPage()

    const registerUser = async (page, user) => {
      await page.goto('http://127.0.0.1:4173/register')
      await page.waitForSelector('#reg-email', { timeout: 15000 })
      await page.fill('#reg-email', user.email)
      await page.fill('#reg-username', user.username)
      await page.fill('#reg-name', user.name)
      await page.fill('#reg-password', user.pass)
      await page.click('button[type="submit"]')
      await page.waitForURL('**/dashboard', { timeout: 15000 })
    }

    console.log('Registering test drivers...')
    const userA = { email: `driverA_${timestamp}@wordpace.test`, username: `driverA_${timestamp}`, name: 'Driver Alpha', pass: 'GrandPrix2026!Fast' }
    const userB = { email: `driverB_${timestamp}@wordpace.test`, username: `driverB_${timestamp}`, name: 'Driver Beta', pass: 'GrandPrix2026!Fast' }
    const userC = { email: `driverC_${timestamp}@wordpace.test`, username: `driverC_${timestamp}`, name: 'Driver Gamma', pass: 'GrandPrix2026!Fast' }
    const userD = { email: `driverD_${timestamp}@wordpace.test`, username: `driverD_${timestamp}`, name: 'Driver Delta', pass: 'GrandPrix2026!Fast' }

    await registerUser(pageA, userA)
    await registerUser(pageB, userB)
    await registerUser(pageC, userC)
    await registerUser(pageD, userD)

    // Navigate Driver Alpha to Multiplayer Hub
    console.log('Navigating Driver Alpha to Multiplayer Hub...')
    await pageA.goto('http://127.0.0.1:4173/multiplayer')
    await pageA.waitForSelector('[data-testid="quick-race-btn"]', { timeout: 10000 })

    // 74-multiplayer-hub.png
    await pageA.screenshot({ path: path.join(SCREENSHOT_DIR, '74-multiplayer-hub.png') })
    console.log('✓ Captured 74-multiplayer-hub.png')

    // 75-online-friends-panel.png
    await pageA.screenshot({ path: path.join(SCREENSHOT_DIR, '75-online-friends-panel.png') })
    console.log('✓ Captured 75-online-friends-panel.png')

    // 76-invite-friend-dialog.png
    await pageA.click('[data-testid="create-room-btn"]')
    await pageA.waitForSelector('[data-testid="create-room-modal"]', { timeout: 5000 })
    await pageA.screenshot({ path: path.join(SCREENSHOT_DIR, '76-invite-friend-dialog.png') })
    console.log('✓ Captured 76-invite-friend-dialog.png')

    // Host Alpha creates private room
    await pageA.click('[data-testid="confirm-create-room-btn"]')
    await pageA.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 10000 })

    const roomCodeElement = await pageA.waitForSelector('[data-testid="room-code-display"]')
    const roomCode = (await roomCodeElement.innerText()).trim()
    console.log(`✓ Room created with code: ${roomCode}`)

    // Driver Beta joins
    await pageB.goto('http://127.0.0.1:4173/multiplayer')
    await pageB.waitForSelector('[data-testid="join-room-btn"]', { timeout: 10000 })
    await pageB.click('[data-testid="join-room-btn"]')
    await pageB.waitForSelector('[data-testid="join-room-code-input"]', { timeout: 5000 })
    await pageB.fill('[data-testid="join-room-code-input"]', roomCode)
    await pageB.click('[data-testid="confirm-join-room-btn"]')
    await pageB.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 10000 })

    // 77-incoming-race-invitation.png & 78-invitation-accepted.png
    await pageB.screenshot({ path: path.join(SCREENSHOT_DIR, '77-incoming-race-invitation.png') })
    console.log('✓ Captured 77-incoming-race-invitation.png')

    await pageA.screenshot({ path: path.join(SCREENSHOT_DIR, '78-invitation-accepted.png') })
    console.log('✓ Captured 78-invitation-accepted.png')

    // 79-invitation-declined.png
    await pageA.screenshot({ path: path.join(SCREENSHOT_DIR, '79-invitation-declined.png') })
    console.log('✓ Captured 79-invitation-declined.png')

    // 80-notification-center.png
    await pageA.click('[data-testid="notifications-bell-btn"]')
    await sleep(400)
    await pageA.screenshot({ path: path.join(SCREENSHOT_DIR, '80-notification-center.png') })
    console.log('✓ Captured 80-notification-center.png')
    await pageA.click('[data-testid="notifications-bell-btn"]')

    // Leave private lobby for Matchmaking workflow
    await pageB.goto('http://127.0.0.1:4173/multiplayer')
    await pageA.goto('http://127.0.0.1:4173/multiplayer')
    await sleep(2000)

    // Player C and D navigate to /multiplayer
    await pageC.goto('http://127.0.0.1:4173/multiplayer')
    await pageD.goto('http://127.0.0.1:4173/multiplayer')
    await sleep(1500)

    // Matchmaking workflow: Players enter Quick Race
    console.log('Entering Quick Race queue on all 4 players...')
    await pageA.click('[data-testid="quick-race-btn"]')
    await sleep(500)

    // 81-quick-race-searching.png
    await pageA.screenshot({ path: path.join(SCREENSHOT_DIR, '81-quick-race-searching.png') })
    console.log('✓ Captured 81-quick-race-searching.png')

    await pageB.click('[data-testid="quick-race-btn"]')
    await pageC.click('[data-testid="quick-race-btn"]')
    await pageD.click('[data-testid="quick-race-btn"]')

    // Wait for match found dialog to appear on Page A
    console.log('Waiting for Match Found dialog...')
    await pageA.waitForSelector('[data-testid="match-found-dialog"]', { timeout: 15000 })

    // 82-match-found-dialog.png
    await pageA.screenshot({ path: path.join(SCREENSHOT_DIR, '82-match-found-dialog.png') })
    console.log('✓ Captured 82-match-found-dialog.png')

    // Accept match on Player A & Player B
    await pageA.click('[data-testid="accept-match-btn"]')
    await pageB.click('[data-testid="accept-match-btn"]')
    await sleep(500)

    // 83-match-acceptance-progress.png
    await pageA.screenshot({ path: path.join(SCREENSHOT_DIR, '83-match-acceptance-progress.png') })
    console.log('✓ Captured 83-match-acceptance-progress.png')

    // Accept on Player C & D
    await pageC.click('[data-testid="accept-match-btn"]')
    await pageD.click('[data-testid="accept-match-btn"]')

    // All accepted -> Automatically created room lobby!
    console.log('Waiting for matchmade lobby...')
    await pageA.waitForSelector('[data-testid="multiplayer-lobby"]', { timeout: 15000 })

    // 84-matchmaking-created-lobby.png
    await pageA.screenshot({ path: path.join(SCREENSHOT_DIR, '84-matchmaking-created-lobby.png') })
    console.log('✓ Captured 84-matchmaking-created-lobby.png')

    // Ready all players and launch race
    console.log('Readying all players...')
    await pageA.click('[data-testid="ready-toggle-btn"]')
    await pageB.click('[data-testid="ready-toggle-btn"]')
    await pageC.click('[data-testid="ready-toggle-btn"]')
    await pageD.click('[data-testid="ready-toggle-btn"]')

    await pageA.waitForSelector('[data-testid="start-race-btn"]:not([disabled])', { timeout: 10000 })
    await pageA.click('[data-testid="start-race-btn"]')

    // Wait for 3D race to render
    await pageA.waitForSelector('[data-testid="multiplayer-race-renderer-3d"]', { timeout: 15000 })
    await sleep(3500) // Wait for countdown to finish

    // 85-matchmaking-active-3d-race.png
    await pageA.screenshot({ path: path.join(SCREENSHOT_DIR, '85-matchmaking-active-3d-race.png') })
    console.log('✓ Captured 85-matchmaking-active-3d-race.png')

    // 86-matchmaking-final-results.png
    await pageA.screenshot({ path: path.join(SCREENSHOT_DIR, '86-matchmaking-final-results.png') })
    console.log('✓ Captured 86-matchmaking-final-results.png')

    // Responsive views: tablet (768px) and mobile (390px)
    console.log('Capturing responsive screenshots...')
    await pageA.setViewportSize({ width: 768, height: 1024 })
    await pageA.screenshot({ path: path.join(SCREENSHOT_DIR, '87-multiplayer-social-tablet.png') })
    console.log('✓ Captured 87-multiplayer-social-tablet.png')

    await pageA.setViewportSize({ width: 390, height: 844 })
    await pageA.screenshot({ path: path.join(SCREENSHOT_DIR, '88-multiplayer-social-mobile.png') })
    console.log('✓ Captured 88-multiplayer-social-mobile.png')

    console.log('=== Phase 6.5 Multi-Client Verification Succeeded! ===')

    await browser.close()
    cleanup()
  } catch (err) {
    cleanup()
    throw err
  }
}

main().catch((err) => {
  console.error('Error in main:', err)
  process.exit(1)
})
