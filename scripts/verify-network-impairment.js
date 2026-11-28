/**
 * Wordpace Phase 6.7 C1.3b — Controlled Network Impairment Verification
 *
 * Usage:
 *   node scripts/verify-network-impairment.js --profile=A
 *   node scripts/verify-network-impairment.js --profile=B
 *   node scripts/verify-network-impairment.js --profile=C
 *
 * Profiles:
 *   A — Baseline (0ms added delay, direct loopback to 3098)
 *   B — Moderate Latency (~75ms one-way TCP stream delay via proxy 3099 -> 3098, 0ms jitter)
 *   C — Unstable Latency (~125ms one-way TCP stream delay, ±50ms seeded jitter via proxy 3099 -> 3098)
 */

import net from 'net'
import path from 'path'
import fs from 'fs'
import { performance } from 'perf_hooks'
import { spawn, execSync } from 'child_process'
import { io as Client } from 'socket.io-client'
import { OperationLedger } from './lib/operationLedger.js'

const rootDir = process.cwd()
const serverEnvPath = path.resolve(rootDir, 'server', '.env.test')
if (fs.existsSync(serverEnvPath)) {
  const envContent = fs.readFileSync(serverEnvPath, 'utf8')
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIdx = trimmed.indexOf('=')
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim()
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '')
      if (!process.env[key]) {
        process.env[key] = val
      }
    }
  }
}

const PROFILES = {
  A: {
    id: 'A',
    name: 'Baseline',
    oneWayDelayMs: 0,
    jitterMs: 0,
    packetLossPct: 0,
    useProxy: false,
    seed: null,
  },
  B: {
    id: 'B',
    name: 'Moderate Latency',
    oneWayDelayMs: 75,
    jitterMs: 0,
    packetLossPct: 0,
    useProxy: true,
    seed: null,
  },
  C: {
    id: 'C',
    name: 'Unstable Latency',
    oneWayDelayMs: 125,
    jitterMs: 50,
    packetLossPct: 0,
    useProxy: true,
    seed: 6713,
  },
}

const profileArg = process.argv.find((a) => a.startsWith('--profile='))
const profileKey = (profileArg ? profileArg.split('=')[1] : 'A').toUpperCase()
if (!PROFILES[profileKey]) {
  console.error(`Unsupported profile '${profileKey}'. Allowed for C1.3b: A, B, C`)
  process.exit(2)
}
const activeProfile = PROFILES[profileKey]

function log(phase, message) {
  console.log(`[${new Date().toISOString()}] [${phase}] ${message}`)
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function getSanitizedDbEndpoint(dbUrl) {
  if (!dbUrl) return 'unknown'
  try {
    const u = new URL(dbUrl)
    return `${u.hostname}${u.pathname}`
  } catch {
    return 'invalid-url'
  }
}

function percentile(sortedArr, p) {
  if (sortedArr.length === 0) return 0
  const idx = Math.min(sortedArr.length - 1, Math.max(0, Math.ceil((p / 100) * sortedArr.length) - 1))
  return Number(sortedArr[idx].toFixed(2))
}

function computeStats(values) {
  if (values.length === 0) {
    return { count: 0, min: 0, median: 0, p95: 0, max: 0 }
  }
  const sorted = [...values].sort((a, b) => a - b)
  return {
    count: sorted.length,
    min: Number(sorted[0].toFixed(2)),
    median: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    max: Number(sorted[sorted.length - 1].toFixed(2)),
  }
}

// ── Isolated User-Space TCP Stream Delay Proxy (Ordered FIFO + Seeded Jitter) ─
function createTcpDelayProxy(listenPort, targetPort, oneWayDelayMs, jitterMs = 0, seed = 6713) {
  const activeTimers = new Set()
  const activeSockets = new Set()
  const rng = mulberry32(seed || 6713)
  const scheduledDelaySamples = []
  const rawJitterSamples = []
  let maxQueueDepth = 0

  const server = net.createServer((clientSock) => {
    activeSockets.add(clientSock)
    const upstreamSock = net.createConnection({ host: '127.0.0.1', port: targetPort })
    activeSockets.add(upstreamSock)

    let lastClientToServerDeliverAt = 0
    let lastServerToClientDeliverAt = 0

    const forwardWithDelay = (chunk, destSock, isClientToServer) => {
      const now = performance.now()
      const jitter = jitterMs > 0 ? (rng() * 2 - 1) * jitterMs : 0
      rawJitterSamples.push(Number(jitter.toFixed(2)))
      const targetDelay = Math.max(0, oneWayDelayMs + jitter)
      let deliverAt = now + targetDelay

      if (isClientToServer) {
        deliverAt = Math.max(lastClientToServerDeliverAt, deliverAt)
        lastClientToServerDeliverAt = deliverAt
      } else {
        deliverAt = Math.max(lastServerToClientDeliverAt, deliverAt)
        lastServerToClientDeliverAt = deliverAt
      }

      const effectiveWaitMs = Math.max(0, deliverAt - now)
      scheduledDelaySamples.push(Number(effectiveWaitMs.toFixed(2)))

      const timer = setTimeout(() => {
        activeTimers.delete(timer)
        if (!destSock.destroyed && destSock.writable) {
          destSock.write(chunk)
        }
      }, effectiveWaitMs)
      activeTimers.add(timer)
      if (activeTimers.size > maxQueueDepth) {
        maxQueueDepth = activeTimers.size
      }
    }

    clientSock.on('data', (chunk) => forwardWithDelay(chunk, upstreamSock, true))
    upstreamSock.on('data', (chunk) => forwardWithDelay(chunk, clientSock, false))

    const closeBoth = () => {
      if (!clientSock.destroyed) clientSock.destroy()
      if (!upstreamSock.destroyed) upstreamSock.destroy()
      activeSockets.delete(clientSock)
      activeSockets.delete(upstreamSock)
    }

    clientSock.on('error', closeBoth)
    upstreamSock.on('error', closeBoth)
    clientSock.on('close', closeBoth)
    upstreamSock.on('close', closeBoth)
  })

  return {
    start: () =>
      new Promise((resolve, reject) => {
        server.once('error', reject)
        server.listen(listenPort, '127.0.0.1', () => {
          log('PROXY', `TCP Stream Delay Proxy listening on 127.0.0.1:${listenPort} -> 127.0.0.1:${targetPort} (one-way=${oneWayDelayMs}ms, jitter=±${jitterMs}ms, seed=${seed})`)
          resolve()
        })
      }),
    getMetrics: () => ({
      scheduledDelayMs: computeStats(scheduledDelaySamples),
      rawJitterMs: computeStats(rawJitterSamples),
      maxProxyQueueDepth: maxQueueDepth,
      fifoNote: 'FIFO monotonic clamping (deliverAt = Math.max(lastDeliverAt, now + delay + jitter)) preserves TCP stream order while compressing negative jitter spikes on closely spaced writes.',
    }),
    stop: () =>
      new Promise((resolve) => {
        for (const t of activeTimers) clearTimeout(t)
        activeTimers.clear()
        for (const s of activeSockets) {
          try { s.destroy() } catch {}
        }
        activeSockets.clear()
        server.close(() => resolve())
      }),
  }
}

const BACKEND_PORT = 3098
const PROXY_PORT = 3099
const BACKEND_URL = `http://127.0.0.1:${BACKEND_PORT}`
const CLIENT_SOCKET_URL = activeProfile.useProxy ? `http://127.0.0.1:${PROXY_PORT}` : BACKEND_URL

let backendProc = null
let proxyInstance = null
const activeClientSockets = []

function killBackendTree() {
  if (!backendProc) return
  try {
    if (process.platform === 'win32' && backendProc.pid) {
      execSync(`taskkill /pid ${backendProc.pid} /T /F`, { stdio: 'ignore' })
    } else {
      backendProc.kill('SIGTERM')
    }
  } catch {}
  backendProc = null
}

async function cleanupAndExit(code = 0) {
  log('TEARDOWN', `Cleaning up sockets, proxy, and backend (exit code ${code})...`)
  for (const s of activeClientSockets) {
    try {
      s.io.opts.reconnection = false
      s.disconnect()
    } catch {}
  }
  if (proxyInstance) {
    try { await proxyInstance.stop() } catch {}
    proxyInstance = null
  }
  killBackendTree()
  setTimeout(() => process.exit(code), 300)
}

process.on('SIGINT', () => cleanupAndExit(130))
process.on('SIGTERM', () => cleanupAndExit(143))

async function spawnTestBackend() {
  log('BACKEND', `Spawning dedicated test backend on port ${BACKEND_PORT}...`)
  const env = {
    ...process.env,
    PORT: String(BACKEND_PORT),
    HOST: '127.0.0.1',
    NODE_ENV: 'test',
    STORAGE_ENGINE: 'postgresql',
    ALLOW_IN_MEMORY_DB: 'false',
    SESSION_SECRET: 'network_impairment_c13b_secret_32_chars_ok',
    AI_PROVIDER: 'mock',
  }

  backendProc = spawn('npx', ['tsx', 'src/server.ts'], {
    cwd: path.resolve(rootDir, 'server'),
    env,
    stdio: 'pipe',
    shell: true,
  })

  backendProc.stdout.on('data', (d) => {
    const s = d.toString().trim()
    if (s.includes('[RACE ENGINE]') || s.includes('Error') || s.includes('error')) {
      log('BACKEND_OUT', s)
    }
  })

  backendProc.stderr.on('data', (d) => {
    const s = d.toString().trim()
    if (s && !s.includes('ExperimentalWarning') && !s.includes('punycode')) {
      log('BACKEND_STDERR', s)
    }
  })

  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(`${BACKEND_URL}/api/v1/health/live`)
      if (res.ok) {
        log('BACKEND', `Test backend is live and responding on port ${BACKEND_PORT}.`)
        return
      }
    } catch {}
    await sleep(500)
  }
  throw new Error(`Backend failed to respond on ${BACKEND_URL} within 60s`)
}

async function createRacer(prefix) {
  const shortId = Math.random().toString(36).substring(2, 7)
  const username = `ni_${prefix.slice(0, 4)}_${shortId}`
  const email = `${username}@wordpace.test`
  const password = 'SuperSecurePassphrase2026!'

  const regRes = await fetch(`${BACKEND_URL}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email,
      username,
      displayName: `Racer ${username}`,
      password,
    }),
  })
  const regJson = await regRes.json()
  if (!regRes.ok) {
    throw new Error(`Racer registration failed: ${JSON.stringify(regJson)}`)
  }
  const setCookie = regRes.headers.get('set-cookie') || ''
  const cookieMatch = setCookie.match(/wordpace_session=([^;]+)/)
  return {
    id: regJson.user.id,
    username,
    displayName: regJson.user.displayName,
    token: cookieMatch ? cookieMatch[1] : '',
  }
}

function safeSocketEmit(socket, event, payload, timeoutMs = 8000) {
  return new Promise((resolve) => {
    let settled = false
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true
        resolve({ success: false, timeout: true, error: { code: 'ACK_TIMEOUT', message: `${event} timed out` } })
      }
    }, timeoutMs)

    socket.emit(event, payload, (res) => {
      if (!settled) {
        settled = true
        clearTimeout(timer)
        resolve(res || { success: true })
      }
    })
  })
}

async function measureRttSamples(socket, count = 12) {
  const samples = []
  for (let i = 0; i < count; i++) {
    const clientTime = Date.now()
    const t0 = performance.now()
    const res = await safeSocketEmit(socket, 'connection:ping', { clientTime }, 8000)
    const rttMs = performance.now() - t0
    if (res && typeof res.serverTime === 'number') {
      samples.push(rttMs)
    }
    await sleep(60)
  }
  return samples
}

function classifyConnectionHealth(medianRttMs) {
  if (medianRttMs < 120) return 'healthy'
  if (medianRttMs <= 300) return 'degraded'
  return 'poor'
}

async function run() {
  const startPerf = performance.now()
  log('MAIN', `=== STARTING PHASE 6.7 C1.3b PROFILE ${activeProfile.id} (${activeProfile.name}) ===`)

  const dbEndpoint = getSanitizedDbEndpoint(process.env.DATABASE_URL)
  log('DB_CHECK', `Verified Neon PostgreSQL test branch endpoint: ${dbEndpoint}`)
  if (!dbEndpoint.includes('neon.tech') || dbEndpoint.includes('fragrant-queen')) {
    throw new Error(`Unsafe or unexpected database endpoint: ${dbEndpoint}`)
  }

  await spawnTestBackend()

  if (activeProfile.useProxy) {
    proxyInstance = createTcpDelayProxy(
      PROXY_PORT,
      BACKEND_PORT,
      activeProfile.oneWayDelayMs,
      activeProfile.jitterMs,
      activeProfile.seed || 6713,
    )
    await proxyInstance.start()
  }

  const racerA = await createRacer('host')
  const racerB = await createRacer('guest')
  log('AUTH', `Registered Racer A (${racerA.username}) and Racer B (${racerB.username})`)

  const socketA = Client(CLIENT_SOCKET_URL, {
    transports: ['websocket'],
    reconnection: false,
    extraHeaders: { cookie: `wordpace_session=${racerA.token}` },
  })
  const socketB = Client(CLIENT_SOCKET_URL, {
    transports: ['websocket'],
    reconnection: false,
    extraHeaders: { cookie: `wordpace_session=${racerB.token}` },
  })
  activeClientSockets.push(socketA, socketB)

  let unexpectedDisconnects = 0
  socketA.on('disconnect', (reason) => {
    if (reason !== 'io client disconnect') unexpectedDisconnects++
  })
  socketB.on('disconnect', (reason) => {
    if (reason !== 'io client disconnect') unexpectedDisconnects++
  })

  await Promise.all([
    new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Socket A connect timeout')), 10000)
      socketA.once('connection:ready', () => { clearTimeout(t); resolve() })
    }),
    new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Socket B connect timeout')), 10000)
      socketB.once('connection:ready', () => { clearTimeout(t); resolve() })
    }),
  ])
  log('SOCKET', `Both sockets connected via ${CLIENT_SOCKET_URL}`)

  const rttSamples = await measureRttSamples(socketA, 12)
  log('RTT', `Initial RTT samples (${rttSamples.length}): ${JSON.stringify(computeStats(rttSamples))}`)

  // Deterministic passage selection: 'science' + 'short' uniquely selects 'sci-002' ("Cellular Mitosis", 219 chars)
  const createRes = await safeSocketEmit(socketA, 'room:create', {
    name: `Impairment C1.3b Profile ${activeProfile.id}`,
    maxPlayers: 2,
    settings: { length: 'short', category: 'science', difficulty: 'medium' },
  })
  if (!createRes.success || !createRes.data) throw new Error(`room:create failed: ${JSON.stringify(createRes)}`)
  const room = createRes.data

  const joinRes = await safeSocketEmit(socketB, 'room:join', { code: room.code })
  if (!joinRes.success) throw new Error(`room:join failed: ${JSON.stringify(joinRes)}`)

  await safeSocketEmit(socketA, 'room:setReady', { isReady: true })
  await safeSocketEmit(socketB, 'room:setReady', { isReady: true })

  // Snapshot telemetry separating server emission timestamps, client receipt timestamps, and buffer occupancy
  const serverEmissionTimes = []
  const clientReceiptTimes = []
  const snapshotVersions = []
  let maxVersionSeen = -1
  let duplicateSnapshots = 0
  let prematureVisualFinishCount = 0

  // Mirror production SnapshotInterpolationBuffer capacities (default 20, renderer 25)
  const defaultBuffer = []
  const rendererBuffer = []
  let maxDefaultBufferOccupancy = 0
  let maxRendererBufferOccupancy = 0

  let countdownA = null
  let countdownB = null
  socketA.on('race:countdown', (d) => { countdownA = d })
  socketB.on('race:countdown', (d) => { countdownB = d })

  socketA.on('race:snapshot', (snap) => {
    const receiptPerf = performance.now()
    if (snap.version <= maxVersionSeen) {
      duplicateSnapshots++
      return
    }
    maxVersionSeen = snap.version
    snapshotVersions.push(snap.version)
    serverEmissionTimes.push(snap.serverTime)
    clientReceiptTimes.push(receiptPerf)

    defaultBuffer.push(snap)
    if (defaultBuffer.length > 20) defaultBuffer.shift()
    maxDefaultBufferOccupancy = Math.max(maxDefaultBufferOccupancy, defaultBuffer.length)

    rendererBuffer.push(snap)
    if (rendererBuffer.length > 25) rendererBuffer.shift()
    maxRendererBufferOccupancy = Math.max(maxRendererBufferOccupancy, rendererBuffer.length)

    for (const p of snap.players) {
      if (!p.isFinished && p.progressNormalized >= 1.0) {
        prematureVisualFinishCount++
      }
    }
  })

  let raceCompletedPayload = null
  socketA.on('race:completed', (d) => { raceCompletedPayload = d })

  let persistenceSaved = false
  let persistenceRetryCount = 0
  socketA.on('race:persistenceStatus', (d) => {
    if (d.status === 'SAVED') {
      persistenceSaved = true
      persistenceRetryCount = d.retryCount ?? 0
    }
  })

  const startedPromise = new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('race:started timeout')), 15000)
    socketA.once('race:started', (d) => { clearTimeout(t); resolve(d) })
  })

  const startRes = await safeSocketEmit(socketA, 'race:start', { roomId: room.id })
  if (!startRes.success || !startRes.data) throw new Error(`race:start failed: ${JSON.stringify(startRes)}`)
  const raceId = startRes.data.raceId

  await startedPromise
  if (!countdownA?.passage?.text || countdownA.passage.text !== countdownB?.passage?.text) {
    throw new Error('Canonical passage missing or mismatched')
  }
  const passageText = countdownA.passage.text
  const passageCharCount = passageText.length
  log('RACE', `Race ${raceId} started. Canonical passage: "${countdownA.passage.title}" (${passageCharCount} chars)`)

  // Independent per-participant OperationLedger
  const ledger = new OperationLedger()
  const ackLatenciesA = []
  const ackLatenciesB = []
  const inFlightPromises = []
  let seqA = 1
  let seqB = 1
  let cursorA = 0
  let cursorB = 0

  const sendAsyncBatch = (socket, participantId, ops, isReplay = false) => {
    const scheduledAt = performance.now()
    const sentAt = performance.now()
    if (!isReplay) {
      for (const op of ops) {
        ledger.recordUniqueSubmission(participantId, op.sequenceNumber, scheduledAt, sentAt)
      }
    } else {
      for (let i = 0; i < ops.length; i++) {
        ledger.recordDuplicateReplay(participantId)
      }
    }

    const p = safeSocketEmit(socket, 'race:inputBatch', { raceId, operations: ops }, 8000).then((res) => {
      const ackedAt = performance.now()
      const latency = ackedAt - sentAt
      if (participantId === racerA.id) ackLatenciesA.push(latency)
      else ackLatenciesB.push(latency)

      if (!res.success) {
        throw new Error(`Input batch failed for ${participantId}: ${JSON.stringify(res)}`)
      }
      if (typeof res.data?.acceptedSeq === 'number') {
        ledger.recordAckUpTo(participantId, res.data.acceptedSeq, ackedAt)
      }
      const sp = res.data?.snapshot?.players?.find((pl) => pl.id === participantId)
      if (sp) {
        ledger.updateAuthoritativeStats(participantId, sp)
      }
      return res.data
    })
    inFlightPromises.push(p)
    return p
  }

  // Step 1: Deliberate error + backspace + duplicate replay on Racer A (awaited once to assert strict barrier)
  const firstSliceA = passageText.slice(0, 10)
  const firstOpsA = firstSliceA.split('').map((ch) => ({
    sequenceNumber: seqA++,
    opType: 'char',
    character: ch,
    timestamp: Date.now(),
  }))
  cursorA += firstSliceA.length
  await sendAsyncBatch(socketA, racerA.id, firstOpsA)

  const wrongCh = passageText[cursorA] === 'x' ? 'y' : 'x'
  const errSeq = seqA++
  const bsSeq = seqA++
  const errRes = await sendAsyncBatch(socketA, racerA.id, [
    { sequenceNumber: errSeq, opType: 'char', character: wrongCh, timestamp: Date.now() },
    { sequenceNumber: bsSeq, opType: 'backspace', timestamp: Date.now() },
  ])
  const pErr = errRes.snapshot.players.find((pl) => pl.id === racerA.id)
  if (pErr.incorrectInputs !== 1 || pErr.corrections !== 1 || pErr.isStrictBlocked !== false) {
    throw new Error(`Strict barrier assertion failed: ${JSON.stringify(pErr)}`)
  }

  const dupRes = await sendAsyncBatch(socketA, racerA.id, [
    { sequenceNumber: bsSeq, opType: 'char', character: passageText[cursorA], timestamp: Date.now() },
  ], true)
  const pDup = dupRes.snapshot.players.find((pl) => pl.id === racerA.id)
  if (pDup.validatedCursorIndex !== cursorA) {
    throw new Error(`Duplicate replay altered cursor! expected=${cursorA}, got=${pDup.validatedCursorIndex}`)
  }
  log('INTEGRITY', '✓ Strict error barrier, backspace correction, and duplicate seq replay verified.')

  // Step 2: Controlled Asynchronous Input Scheduler (~120 WPM = 5 chars every 500ms, NOT awaiting acks sequentially)
  const SCHEDULE_INTERVAL_MS = 500
  const MAX_OUTSTANDING_OPS = 50 // 10 batches max outstanding
  const scheduleStartPerf = performance.now()
  let tickIndex = 0
  let lastProgressLogPerf = performance.now()

  while (cursorA < passageCharCount || cursorB < passageCharCount) {
    tickIndex++
    // Bounded outstanding ack window
    while (ledger.getPendingCount(racerA.id) >= MAX_OUTSTANDING_OPS || ledger.getPendingCount(racerB.id) >= MAX_OUTSTANDING_OPS) {
      await sleep(25)
    }

    if (cursorA < passageCharCount) {
      const sliceA = passageText.slice(cursorA, cursorA + 5)
      const opsA = sliceA.split('').map((ch) => ({
        sequenceNumber: seqA++,
        opType: 'char',
        character: ch,
        timestamp: Date.now(),
      }))
      cursorA += sliceA.length
      sendAsyncBatch(socketA, racerA.id, opsA)
    }

    if (cursorB < passageCharCount) {
      const sliceB = passageText.slice(cursorB, cursorB + 5)
      const opsB = sliceB.split('').map((ch) => ({
        sequenceNumber: seqB++,
        opType: 'char',
        character: ch,
        timestamp: Date.now(),
      }))
      cursorB += sliceB.length
      sendAsyncBatch(socketB, racerB.id, opsB)
    }

    if (performance.now() - lastProgressLogPerf >= 5000) {
      lastProgressLogPerf = performance.now()
      log('PROGRESS', `Profile ${activeProfile.id}: Scheduled A=${cursorA}/${passageCharCount} (pending=${ledger.getPendingCount(racerA.id)}), B=${cursorB}/${passageCharCount} (pending=${ledger.getPendingCount(racerB.id)})`)
    }

    const nextTickAt = scheduleStartPerf + tickIndex * SCHEDULE_INTERVAL_MS
    const sleepMs = Math.max(0, nextTickAt - performance.now())
    if (sleepMs > 0) await sleep(sleepMs)
  }

  const scheduleEndPerf = performance.now()
  const scheduledTypingDurationSec = Number(((scheduleEndPerf - scheduleStartPerf) / 1000).toFixed(2))

  // Wait for all in-flight input batches to resolve
  await Promise.all(inFlightPromises)
  ledger.assertZeroUnresolved()
  log('LEDGER', '✓ All unique operations accounted for; zero unresolved operations.')

  const postRttSamples = await measureRttSamples(socketA, 8)
  const rttStats = computeStats([...rttSamples, ...postRttSamples])
  const ackStatsA = computeStats(ackLatenciesA)
  const ackStatsB = computeStats(ackLatenciesB)

  for (let w = 0; w < 20; w++) {
    if (raceCompletedPayload && persistenceSaved) break
    await sleep(500)
  }
  if (!raceCompletedPayload || !persistenceSaved) {
    throw new Error(`Completion/persistence incomplete: completed=${!!raceCompletedPayload}, saved=${persistenceSaved}`)
  }

  // Compute separate server emission vs client receipt snapshot intervals
  const serverIntervals = []
  for (let i = 1; i < serverEmissionTimes.length; i++) {
    serverIntervals.push(serverEmissionTimes[i] - serverEmissionTimes[i - 1])
  }
  const clientIntervals = []
  for (let i = 1; i < clientReceiptTimes.length; i++) {
    clientIntervals.push(clientReceiptTimes[i] - clientReceiptTimes[i - 1])
  }
  const serverWindowSec = serverEmissionTimes.length > 1
    ? (serverEmissionTimes[serverEmissionTimes.length - 1] - serverEmissionTimes[0]) / 1000
    : 1
  const clientWindowSec = clientReceiptTimes.length > 1
    ? (clientReceiptTimes[clientReceiptTimes.length - 1] - clientReceiptTimes[0]) / 1000
    : 1

  const finalSnapRes = await safeSocketEmit(socketA, 'race:requestSnapshot', { raceId })
  const finalSnap = finalSnapRes.data
  const finalA = finalSnap.players.find((p) => p.id === racerA.id)
  const finalB = finalSnap.players.find((p) => p.id === racerB.id)
  if (finalSnap.state !== 'completed' || !finalA.isFinished || !finalB.isFinished || finalA.isDNF || finalB.isDNF) {
    throw new Error(`Final completion assertion failed: ${JSON.stringify(finalSnap)}`)
  }

  const detailRes = await fetch(`${BACKEND_URL}/api/v1/multiplayer/history/${raceId}`, {
    headers: { cookie: `wordpace_session=${racerA.token}` },
  })
  const detailJson = await detailRes.json()
  if (!detailRes.ok || !detailJson.success) throw new Error(`History detail failed: ${JSON.stringify(detailJson)}`)
  const persistedParticipants = detailJson.data.participants
  const histA = persistedParticipants.find((p) => p.userId === racerA.id)
  const histB = persistedParticipants.find((p) => p.userId === racerB.id)
  if (persistedParticipants.length !== 2 || histA.integrityStatus !== 'SERVER_VALIDATED' || histB.integrityStatus !== 'SERVER_VALIDATED') {
    throw new Error(`Persistence integrity check failed: ${JSON.stringify(persistedParticipants)}`)
  }

  const totalElapsedSeconds = Number(((performance.now() - startPerf) / 1000).toFixed(2))
  let gitHead = 'unknown'
  try { gitHead = execSync('git rev-parse --short HEAD').toString().trim() } catch {}

  const profileResult = {
    profile: activeProfile,
    command: `node scripts/run-with-watchdog.js scripts/verify-network-impairment.js 180000 3098,3099 --profile=${activeProfile.id}`,
    raceId,
    passage: { title: countdownA.passage.title, characterCount: passageCharCount },
    scheduledTypingDurationSec,
    measuredRttMs: rttStats,
    connectionHealthClassification: classifyConnectionHealth(rttStats.median),
    inputAckLatencyMs: {
      racerA: ackStatsA,
      racerB: ackStatsB,
    },
    operationLedgers: ledger.getAllSummaries(),
    snapshotTelemetry: {
      totalUniqueSnapshots: snapshotVersions.length,
      duplicateSnapshotsRejected: duplicateSnapshots,
      prematureVisualFinishCount,
      periodicSnapshots: 0,
      inputTriggeredSnapshots: snapshotVersions.length,
      rootCauseNote: 'socketServer.ts broadcasts snapshots reactively on input/lifecycle events without a periodic 10Hz setInterval timer.',
      serverEmissionIntervalMs: computeStats(serverIntervals),
      serverEmissionFrequencyHz: Number((serverEmissionTimes.length / Math.max(0.1, serverWindowSec)).toFixed(2)),
      clientReceiptIntervalMs: computeStats(clientIntervals),
      clientReceiptFrequencyHz: Number((clientReceiptTimes.length / Math.max(0.1, clientWindowSec)).toFixed(2)),
      productionBufferOccupancy: {
        defaultConfiguredCapacity: 20,
        defaultMaxObserved: maxDefaultBufferOccupancy,
        rendererConfiguredCapacity: 25,
        rendererMaxObserved: maxRendererBufferOccupancy,
        docVsCodeNote: 'docs/NETWORK_INTERPOLATION.md documented 10 snapshots; production SnapshotInterpolationBuffer defaults to 20 and MultiplayerRaceRenderer3D uses (100, 25).',
      },
    },
    proxyTelemetry: proxyInstance ? proxyInstance.getMetrics() : null,
    unexpectedDisconnections: unexpectedDisconnects,
    raceCompletion: {
      state: finalSnap.state,
      officialRankings: [
        { rank: finalA.finalRank, username: finalA.username, finishTimestamp: finalA.finishTimestamp, correctWpm: finalA.correctWpm, accuracy: finalA.accuracy, isDNF: finalA.isDNF },
        { rank: finalB.finalRank, username: finalB.username, finishTimestamp: finalB.finishTimestamp, correctWpm: finalB.correctWpm, accuracy: finalB.accuracy, isDNF: finalB.isDNF },
      ],
    },
    persistence: {
      status: detailJson.data.race.persistenceStatus,
      retryCount: persistenceRetryCount,
      raceRecords: 1,
      participantRecords: persistedParticipants.length,
      racerAIntegrity: histA.integrityStatus,
      racerBIntegrity: histB.integrityStatus,
    },
    totalElapsedSeconds,
    exitCode: 0,
  }

  const outPath = path.resolve(rootDir, 'docs', 'network-impairment-verification.json')
  let existingDoc = {
    checkpoint: 'Phase 6.7 C1.3b — Telemetry Correction & Unstable Network Verification',
    gitCheckpoint: gitHead,
    environment: {
      os: process.platform,
      databaseEndpoint: dbEndpoint,
      impairmentMechanism: 'Isolated user-space TCP Stream Delay Proxy (net.createServer -> net.createConnection) with FIFO ordering and seeded PRNG jitter.',
    },
    previousHarnessMeasurements: null,
    correctedProfiles: {},
  }

  if (fs.existsSync(outPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(outPath, 'utf8'))
      if (parsed.profiles && !parsed.previousHarnessMeasurements) {
        existingDoc.previousHarnessMeasurements = {
          note: 'Preserved original C1.3 measurements from sequential-ack harness with shared pendingUnacked telemetry defect.',
          profiles: parsed.profiles,
        }
      } else if (parsed.previousHarnessMeasurements) {
        existingDoc.previousHarnessMeasurements = parsed.previousHarnessMeasurements
      }
      if (parsed.correctedProfiles) {
        existingDoc.correctedProfiles = parsed.correctedProfiles
      }
      if (parsed.browserReconciliation) {
        existingDoc.browserReconciliation = parsed.browserReconciliation
      }
    } catch {}
  }

  existingDoc.correctedProfiles[activeProfile.id] = profileResult
  fs.writeFileSync(outPath, JSON.stringify(existingDoc, null, 2))
  log('MAIN', `✓ Corrected Profile ${activeProfile.id} PASSED in ${totalElapsedSeconds}s. Evidence updated in ${outPath}`)
  await cleanupAndExit(0)
}

run().catch(async (err) => {
  log('FATAL', err?.stack || String(err))
  await cleanupAndExit(1)
})
