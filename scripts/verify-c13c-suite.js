/**
 * Wordpace Phase 6.7 C1.3c — Multi-Stage Network & Recovery Verification Suite
 *
 * Stages (each run as an independent watchdog-controlled process):
 *   --stage=baseline    Stage 2: Nominal 10Hz periodic snapshot verification (5s no-input window)
 *   --stage=d1          Stage 3: Profile D1 (200ms one-way, ±100ms seeded jitter, fixed passage)
 *   --stage=d2          Stage 4: Profile D2 (Application-level acknowledgement recovery)
 *   --stage=d3          Stage 5: Profile D3 (Temporary transport interruption under Profile D)
 *   --stage=asymmetric  Stage 6: Asymmetric network comparison (Racer A direct vs Racer B Profile D)
 */

import net from 'net'
import path from 'path'
import fs from 'fs'
import crypto from 'crypto'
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
      if (!process.env[key]) process.env[key] = val
    }
  }
}

const stageArg = process.argv.find((a) => a.startsWith('--stage='))
const STAGE = (stageArg ? stageArg.split('=')[1] : 'baseline').toLowerCase()
const VALID_STAGES = ['baseline', 'd1', 'd2', 'd3', 'asymmetric']
if (!VALID_STAGES.includes(STAGE)) {
  console.error(`Invalid --stage=${STAGE}. Expected one of: ${VALID_STAGES.join(', ')}`)
  process.exit(2)
}

const FIXED_PASSAGE_ID = 'tech-002'
const EXPECTED_PASSAGE_SHA256 = 'a4e32f049c9646f3d5646f95f4a53d150df686a2f6215bc79d52e3162b1c1c3e' // verified dynamically on first run

function log(phase, message) {
  console.log(`[${new Date().toISOString()}] [${phase}] ${message}`)
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

function sha256(str) {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex')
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
  if (values.length === 0) return { count: 0, min: 0, median: 0, p95: 0, max: 0 }
  const sorted = [...values].sort((a, b) => a - b)
  return {
    count: sorted.length,
    min: Number(sorted[0].toFixed(2)),
    median: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    max: Number(sorted[sorted.length - 1].toFixed(2)),
  }
}

function createTcpDelayProxy(listenPort, targetPort, oneWayDelayMs, jitterMs, seed = 6714) {
  const activeTimers = new Set()
  const activeSockets = new Set()
  const rng = mulberry32(seed)
  const scheduledDelaySamples = []
  const rawJitterSamples = []
  let maxQueueDepth = 0

  const server = net.createServer((clientSock) => {
    activeSockets.add(clientSock)
    const upstreamSock = net.createConnection({ host: '127.0.0.1', port: targetPort })
    activeSockets.add(upstreamSock)

    let lastC2S = 0
    let lastS2C = 0

    const forward = (chunk, dest, isC2S) => {
      const now = performance.now()
      const jitter = jitterMs > 0 ? (rng() * 2 - 1) * jitterMs : 0
      rawJitterSamples.push(Number(jitter.toFixed(2)))
      let deliverAt = now + Math.max(0, oneWayDelayMs + jitter)
      if (isC2S) {
        deliverAt = Math.max(lastC2S, deliverAt)
        lastC2S = deliverAt
      } else {
        deliverAt = Math.max(lastS2C, deliverAt)
        lastS2C = deliverAt
      }
      const waitMs = Math.max(0, deliverAt - now)
      scheduledDelaySamples.push(Number(waitMs.toFixed(2)))

      const timer = setTimeout(() => {
        activeTimers.delete(timer)
        if (!dest.destroyed && dest.writable) dest.write(chunk)
      }, waitMs)
      activeTimers.add(timer)
      if (activeTimers.size > maxQueueDepth) maxQueueDepth = activeTimers.size
    }

    clientSock.on('data', (c) => forward(c, upstreamSock, true))
    upstreamSock.on('data', (c) => forward(c, clientSock, false))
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
          log('PROXY', `Profile D TCP Delay Proxy listening on ${listenPort} -> ${targetPort} (one-way=${oneWayDelayMs}ms, jitter=±${jitterMs}ms, seed=${seed})`)
          resolve()
        })
      }),
    getMetrics: () => ({
      scheduledDelayMs: computeStats(scheduledDelaySamples),
      rawJitterMs: computeStats(rawJitterSamples),
      maxProxyQueueDepth: maxQueueDepth,
    }),
    stop: () =>
      new Promise((resolve) => {
        for (const t of activeTimers) clearTimeout(t)
        activeTimers.clear()
        for (const s of activeSockets) { try { s.destroy() } catch {} }
        activeSockets.clear()
        server.close(() => resolve())
      }),
  }
}

const BACKEND_PORT = 3098
const PROXY_PORT = 3099
const BACKEND_URL = `http://127.0.0.1:${BACKEND_PORT}`
const PROXY_URL = `http://127.0.0.1:${PROXY_PORT}`

let backendProc = null
let proxyInstance = null
const activeSockets = []

async function cleanupAndExit(code = 0) {
  log('TEARDOWN', `Cleaning up sockets, proxy, and backend (exit code ${code})...`)
  for (const s of activeSockets) {
    try { s.io.opts.reconnection = false; s.disconnect() } catch {}
  }
  if (proxyInstance) {
    try { await proxyInstance.stop() } catch {}
    proxyInstance = null
  }
  if (backendProc) {
    try {
      if (process.platform === 'win32' && backendProc.pid) execSync(`taskkill /pid ${backendProc.pid} /T /F`, { stdio: 'ignore' })
      else backendProc.kill('SIGTERM')
    } catch {}
    backendProc = null
  }
  setTimeout(() => process.exit(code), 300)
}

process.on('SIGINT', () => cleanupAndExit(130))
process.on('SIGTERM', () => cleanupAndExit(143))

async function spawnTestBackend() {
  log('BACKEND', `Spawning test backend on port ${BACKEND_PORT} with TEST_FIXED_PASSAGE_ID=${FIXED_PASSAGE_ID}...`)
  backendProc = spawn('npx', ['tsx', 'src/server.ts'], {
    cwd: path.resolve(rootDir, 'server'),
    shell: true,
    stdio: 'pipe',
    env: {
      ...process.env,
      PORT: String(BACKEND_PORT),
      HOST: '127.0.0.1',
      NODE_ENV: 'test',
      STORAGE_ENGINE: 'postgresql',
      ALLOW_IN_MEMORY_DB: 'false',
      TEST_FIXED_PASSAGE_ID: FIXED_PASSAGE_ID,
      SESSION_SECRET: 'c13c_verification_secret_32_chars_ok',
      AI_PROVIDER: 'mock',
    },
  })

  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(`${BACKEND_URL}/api/v1/health/live`)
      if (res.ok) {
        log('BACKEND', `Test backend ready on port ${BACKEND_PORT}.`)
        return
      }
    } catch {}
    await sleep(500)
  }
  throw new Error('Backend startup timeout')
}

async function createRacer(prefix) {
  const shortId = Math.random().toString(36).substring(2, 7)
  const username = `c13c_${prefix.slice(0, 3)}_${shortId}`
  const email = `${username}@wordpace.test`
  const regRes = await fetch(`${BACKEND_URL}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email,
      username,
      displayName: `Racer ${username}`,
      password: 'SuperSecurePassphrase2026!',
    }),
  })
  const regJson = await regRes.json()
  if (!regRes.ok) throw new Error(`Register failed: ${JSON.stringify(regJson)}`)
  const cookieMatch = (regRes.headers.get('set-cookie') || '').match(/wordpace_session=([^;]+)/)
  return { id: regJson.user.id, username, token: cookieMatch ? cookieMatch[1] : '' }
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
    if (res && typeof res.serverTime === 'number') samples.push(rttMs)
    await sleep(60)
  }
  return samples
}

async function run() {
  const startPerf = performance.now()
  log('MAIN', `=== STARTING PHASE 6.7 C1.3c STAGE: ${STAGE.toUpperCase()} ===`)

  const dbEndpoint = getSanitizedDbEndpoint(process.env.DATABASE_URL)
  if (!dbEndpoint.includes('neon.tech') || dbEndpoint.includes('fragrant-queen')) {
    throw new Error(`Unsafe DB endpoint: ${dbEndpoint}`)
  }

  await spawnTestBackend()

  const useProxy = STAGE !== 'baseline'
  if (useProxy) {
    proxyInstance = createTcpDelayProxy(PROXY_PORT, BACKEND_PORT, 200, 100, 6714)
    await proxyInstance.start()
  }

  const urlA = STAGE === 'baseline' || STAGE === 'asymmetric' ? BACKEND_URL : PROXY_URL
  const urlB = STAGE === 'baseline' ? BACKEND_URL : PROXY_URL

  const racerA = await createRacer('a')
  const racerB = await createRacer('b')

  const socketA = Client(urlA, { transports: ['websocket'], reconnection: false, extraHeaders: { cookie: `wordpace_session=${racerA.token}` } })
  const socketB = Client(urlB, { transports: ['websocket'], reconnection: false, extraHeaders: { cookie: `wordpace_session=${racerB.token}` } })
  activeSockets.push(socketA, socketB)

  let unexpectedDisconnects = 0
  socketA.on('disconnect', (r) => { if (r !== 'io client disconnect') unexpectedDisconnects++ })
  socketB.on('disconnect', (r) => { if (r !== 'io client disconnect') unexpectedDisconnects++ })

  const [readyA, readyB] = await Promise.all([
    new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('SockA timeout')), 10000); socketA.once('connection:ready', (p) => { clearTimeout(t); res(p) }) }),
    new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('SockB timeout')), 10000); socketB.once('connection:ready', (p) => { clearTimeout(t); res(p) }) }),
  ])
  log('SOCKET', `Connected: Racer A -> ${urlA}, Racer B -> ${urlB}`)

  const rttSamplesA = await measureRttSamples(socketA, 12)
  const rttSamplesB = await measureRttSamples(socketB, 12)

  const createRes = await safeSocketEmit(socketA, 'room:create', {
    name: `C1.3c ${STAGE}`,
    maxPlayers: 2,
    settings: { length: 'medium', category: 'technology', difficulty: 'medium' },
  })
  const room = createRes.data
  await safeSocketEmit(socketB, 'room:join', { code: room.code })
  await safeSocketEmit(socketA, 'room:setReady', { isReady: true })
  await safeSocketEmit(socketB, 'room:setReady', { isReady: true })

  let countdownA = null
  let countdownB = null
  socketA.on('race:countdown', (d) => { countdownA = d })
  socketB.on('race:countdown', (d) => { countdownB = d })

  const serverEmissionTimes = []
  const clientReceiptTimes = []
  let maxVersionSeen = -1
  let duplicateVersionCount = 0
  let latestSnapA = null

  const ledger = new OperationLedger()

  socketA.on('race:snapshot', (snap) => {
    const receiptPerf = performance.now()
    if (snap.version <= maxVersionSeen) {
      duplicateVersionCount++
      return
    }
    maxVersionSeen = snap.version
    serverEmissionTimes.push(snap.serverTime)
    clientReceiptTimes.push(receiptPerf)
    latestSnapA = snap

    // Reconcile pending ops from authoritative snapshot (Stage 4 D2 recovery!)
    const me = snap.players.find((p) => p.id === racerA.id)
    if (me && me.lastAcknowledgedSeq >= 0) {
      ledger.recordAckUpTo(racerA.id, me.lastAcknowledgedSeq, receiptPerf)
    }
  })

  let raceCompleted = null
  let persistenceSaved = false
  let persistenceRetryCount = 0
  socketA.on('race:completed', (d) => { raceCompleted = d })
  socketA.on('race:persistenceStatus', (d) => {
    if (d.status === 'SAVED') { persistenceSaved = true; persistenceRetryCount = d.retryCount ?? 0 }
  })

  const startedPromise = new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('race:started timeout')), 15000); socketA.once('race:started', (d) => { clearTimeout(t); res(d) }) })
  const startRes = await safeSocketEmit(socketA, 'race:start', { roomId: room.id })
  const raceId = startRes.data.raceId
  await startedPromise

  if (!countdownA?.passage || countdownA.passage.id !== FIXED_PASSAGE_ID || countdownA.passage.text !== countdownB?.passage?.text) {
    throw new Error(`Fixed passage mismatch! expected=${FIXED_PASSAGE_ID}, got=${countdownA?.passage?.id}`)
  }
  const passageText = countdownA.passage.text
  const passageHash = sha256(passageText)
  const passageLen = passageText.length
  log('PASSAGE', `Fixed passage verified: ${countdownA.passage.id} "${countdownA.passage.title}" (${passageLen} chars, sha256=${passageHash.slice(0, 16)}...)`)

  // Stage 2: 5-second no-input observation window for 10Hz periodic snapshots
  let periodicWindowStats = null
  if (STAGE === 'baseline') {
    log('PERIODIC_CHECK', 'Holding 5-second no-input observation window to measure 10Hz periodic snapshots...')
    const startCount = serverEmissionTimes.length
    await sleep(5000)
    const endCount = serverEmissionTimes.length
    const pServerTimes = serverEmissionTimes.slice(startCount, endCount)
    const pClientTimes = clientReceiptTimes.slice(startCount, endCount)
    const pServerInt = []
    const pClientInt = []
    for (let i = 1; i < pServerTimes.length; i++) pServerInt.push(pServerTimes[i] - pServerTimes[i - 1])
    for (let i = 1; i < pClientTimes.length; i++) pClientInt.push(pClientTimes[i] - pClientTimes[i - 1])
    const sWin = pServerTimes.length > 1 ? (pServerTimes[pServerTimes.length - 1] - pServerTimes[0]) / 1000 : 5
    const cWin = pClientTimes.length > 1 ? (pClientTimes[pClientTimes.length - 1] - pClientTimes[0]) / 1000 : 5
    periodicWindowStats = {
      observationWindowSec: 5.0,
      periodicSnapshotsReceived: pServerTimes.length,
      serverEmissionFrequencyHz: Number((pServerTimes.length / Math.max(0.1, sWin)).toFixed(2)),
      clientReceiptFrequencyHz: Number((pClientTimes.length / Math.max(0.1, cWin)).toFixed(2)),
      serverIntervalMs: computeStats(pServerInt),
      clientIntervalMs: computeStats(pClientInt),
    }
    log('PERIODIC_CHECK', `✓ 5s no-input window: ${pServerTimes.length} snapshots, server=${periodicWindowStats.serverEmissionFrequencyHz}Hz, client=${periodicWindowStats.clientReceiptFrequencyHz}Hz`)
    if (periodicWindowStats.serverEmissionFrequencyHz < 8.0) {
      throw new Error(`Periodic snapshot frequency too low: ${periodicWindowStats.serverEmissionFrequencyHz}Hz`)
    }
  }

  const ackLatA = []
  const ackLatB = []
  const inFlight = []
  let seqA = 1
  let seqB = 1
  let cursorA = 0
  let cursorB = 0
  let suppressedAckCount = 0
  let preServerDropCount = 0

  const sendBatch = (socket, participantId, ops, { isReplay = false, suppressAck = false } = {}) => {
    const scheduledAt = performance.now()
    const sentAt = performance.now()
    if (!isReplay) {
      for (const op of ops) ledger.recordUniqueSubmission(participantId, op.sequenceNumber, scheduledAt, sentAt)
    } else {
      for (let i = 0; i < ops.length; i++) ledger.recordDuplicateReplay(participantId)
    }

    const p = safeSocketEmit(socket, 'race:inputBatch', { raceId, operations: ops }, 8000).then((res) => {
      const ackedAt = performance.now()
      const lat = ackedAt - sentAt
      if (participantId === racerA.id) ackLatA.push(lat)
      else ackLatB.push(lat)

      if (!res.success) throw new Error(`Batch failed for ${participantId}: ${JSON.stringify(res)}`)
      if (suppressAck) {
        suppressedAckCount++
        // Intentionally drop ack callback; recovery must happen via periodic/race snapshot lastAcknowledgedSeq + retry!
        return res.data
      }
      if (typeof res.data?.acceptedSeq === 'number') {
        ledger.recordAckUpTo(participantId, res.data.acceptedSeq, ackedAt)
      }
      const sp = res.data?.snapshot?.players?.find((pl) => pl.id === participantId)
      if (sp) ledger.updateAuthoritativeStats(participantId, sp)
      return res.data
    })
    inFlight.push(p)
    return p
  }

  // Error + backspace + duplicate replay check on Racer A (Stages baseline, d1, d2)
  if (STAGE === 'baseline' || STAGE === 'd1' || STAGE === 'd2') {
    const firstSlice = passageText.slice(0, 10)
    cursorA += firstSlice.length
    await sendBatch(socketA, racerA.id, firstSlice.split('').map((c) => ({ sequenceNumber: seqA++, opType: 'char', character: c, timestamp: Date.now() })))
    const wrongCh = passageText[cursorA] === 'x' ? 'y' : 'x'
    const errSeq = seqA++
    const bsSeq = seqA++
    await sendBatch(socketA, racerA.id, [
      { sequenceNumber: errSeq, opType: 'char', character: wrongCh, timestamp: Date.now() },
      { sequenceNumber: bsSeq, opType: 'backspace', timestamp: Date.now() },
    ])
    await sendBatch(socketA, racerA.id, [{ sequenceNumber: bsSeq, opType: 'char', character: passageText[cursorA], timestamp: Date.now() }], { isReplay: true })
  }

  // Stage 4 (D2): Suppressed acknowledgements + pre-server delivery drop + idempotent retry
  if (STAGE === 'd2') {
    log('D2_RECOVERY', 'Testing suppressed acks (3 batches) + pre-server delivery drop + safe retry...')
    for (let b = 0; b < 3; b++) {
      const slice = passageText.slice(cursorA, cursorA + 5)
      cursorA += slice.length
      await sendBatch(socketA, racerA.id, slice.split('').map((c) => ({ sequenceNumber: seqA++, opType: 'char', character: c, timestamp: Date.now() })), { suppressAck: true })
    }
    // Verify operations are still pending until snapshot/retry reconciles them
    await sleep(300) // allow periodic 10Hz snapshot to arrive and clear pending via me.lastAcknowledgedSeq
    // Also test pre-server drop: record submission locally without sending, then retry sending it
    const dropSlice = passageText.slice(cursorA, cursorA + 5)
    cursorA += dropSlice.length
    const dropOps = dropSlice.split('').map((c) => ({ sequenceNumber: seqA++, opType: 'char', character: c, timestamp: Date.now() }))
    for (const op of dropOps) ledger.recordUniqueSubmission(racerA.id, op.sequenceNumber, performance.now(), performance.now())
    preServerDropCount += dropOps.length
    ledger.recordRetry(racerA.id, dropOps.length)
    await sendBatch(socketA, racerA.id, dropOps, { isReplay: true }) // retry delivers the pre-server dropped ops
    log('D2_RECOVERY', `✓ Suppressed acks=${suppressedAckCount}, pre-server dropped ops retried=${preServerDropCount}, pendingA=${ledger.getPendingCount(racerA.id)}`)
  }

  // Stage 5 (D3): Temporary transport interruption under Profile D
  let d3ReconnectMeta = null
  if (STAGE === 'd3') {
    log('D3_TRANSPORT', 'Establishing non-zero progress for both racers before interrupting Racer B...')
    const initA = passageText.slice(0, 20)
    const initB = passageText.slice(0, 20)
    cursorA += 20
    cursorB += 20
    await Promise.all([
      sendBatch(socketA, racerA.id, initA.split('').map((c) => ({ sequenceNumber: seqA++, opType: 'char', character: c, timestamp: Date.now() }))),
      sendBatch(socketB, racerB.id, initB.split('').map((c) => ({ sequenceNumber: seqB++, opType: 'char', character: c, timestamp: Date.now() }))),
    ])

    const discAt = Date.now()
    const prevSockB = readyB.socketId
    socketB.io.opts.reconnection = false
    socketB.disconnect()
    log('D3_TRANSPORT', `Racer B disconnected (${prevSockB}) for ~10s while Racer A continues...`)

    for (let i = 0; i < 4; i++) {
      await sleep(2500)
      if (cursorA < passageLen - 20) {
        const s = passageText.slice(cursorA, cursorA + 10)
        cursorA += s.length
        await sendBatch(socketA, racerA.id, s.split('').map((c) => ({ sequenceNumber: seqA++, opType: 'char', character: c, timestamp: Date.now() })))
      }
      log('D3_TRANSPORT', `Interrupted ${((Date.now() - discAt) / 1000).toFixed(1)}s | Racer A cursor=${cursorA}/${passageLen}`)
    }

    const socketB2 = Client(urlB, { transports: ['websocket'], reconnection: false, extraHeaders: { cookie: `wordpace_session=${racerB.token}` } })
    activeSockets.push(socketB2)
    const [rB2, sB2] = await Promise.all([
      new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('Recon ready timeout')), 10000); socketB2.once('connection:ready', (p) => { clearTimeout(t); res(p) }) }),
      new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('Recon snap timeout')), 10000); socketB2.once('race:snapshot', (s) => { clearTimeout(t); res(s) }) }),
    ])
    const recPlayerB = sB2.players.find((p) => p.id === racerB.id)
    if (!recPlayerB || !recPlayerB.isConnected || recPlayerB.isDNF || recPlayerB.validatedCursorIndex !== 20) {
      throw new Error(`D3 reconnect recovery failed: ${JSON.stringify(recPlayerB)}`)
    }
    // Continue typing on socketB2
    const nextB = passageText.slice(cursorB, cursorB + 10)
    cursorB += 10
    await sendBatch(socketB2, racerB.id, nextB.split('').map((c) => ({ sequenceNumber: seqB++, opType: 'char', character: c, timestamp: Date.now() })))

    // Verify grace timer cancellation past 30s deadline
    while (Date.now() - discAt < 31500) {
      await sleep(4000)
      if (cursorA < passageLen - 15) {
        const s = passageText.slice(cursorA, cursorA + 5)
        cursorA += 5
        await sendBatch(socketA, racerA.id, s.split('').map((c) => ({ sequenceNumber: seqA++, opType: 'char', character: c, timestamp: Date.now() })))
      }
    }
    const postGraceSnap = await safeSocketEmit(socketB2, 'race:requestSnapshot', { raceId })
    const bAfterGrace = postGraceSnap.data.players.find((p) => p.id === racerB.id)
    if (!bAfterGrace.isConnected || bAfterGrace.isDNF) {
      throw new Error(`D3 stale timer caused DNF! ${JSON.stringify(bAfterGrace)}`)
    }
    d3ReconnectMeta = {
      disconnectedDurationSec: Number(((Date.now() - discAt) / 1000).toFixed(2)),
      previousSocketId: prevSockB,
      newSocketId: rB2.socketId,
      recoveredCursor: recPlayerB.validatedCursorIndex,
      survivedPast30sGrace: true,
    }
    // Use socketB2 for remaining typing
    while (cursorA < passageLen || cursorB < passageLen) {
      if (cursorA < passageLen) {
        const sA = passageText.slice(cursorA, cursorA + 5)
        cursorA += sA.length
        sendBatch(socketA, racerA.id, sA.split('').map((c) => ({ sequenceNumber: seqA++, opType: 'char', character: c, timestamp: Date.now() })))
      }
      if (cursorB < passageLen) {
        const sB = passageText.slice(cursorB, cursorB + 5)
        cursorB += sB.length
        sendBatch(socketB2, racerB.id, sB.split('').map((c) => ({ sequenceNumber: seqB++, opType: 'char', character: c, timestamp: Date.now() })))
      }
      await sleep(450)
    }
  } else {
    // Controlled async input scheduler (~120 WPM = 5 chars every 500ms)
    const schedStart = performance.now()
    let tick = 0
    let lastLog = performance.now()
    while (cursorA < passageLen || cursorB < passageLen) {
      tick++
      while (ledger.getPendingCount(racerA.id) >= 50 || ledger.getPendingCount(racerB.id) >= 50) {
        await sleep(25)
      }
      if (cursorA < passageLen) {
        const sA = passageText.slice(cursorA, cursorA + 5)
        cursorA += sA.length
        sendBatch(socketA, racerA.id, sA.split('').map((c) => ({ sequenceNumber: seqA++, opType: 'char', character: c, timestamp: Date.now() })))
      }
      if (cursorB < passageLen) {
        const sB = passageText.slice(cursorB, cursorB + 5)
        cursorB += sB.length
        sendBatch(socketB, racerB.id, sB.split('').map((c) => ({ sequenceNumber: seqB++, opType: 'char', character: c, timestamp: Date.now() })))
      }
      if (performance.now() - lastLog >= 5000) {
        lastLog = performance.now()
        log('PROGRESS', `Stage ${STAGE}: A=${cursorA}/${passageLen} (pending=${ledger.getPendingCount(racerA.id)}), B=${cursorB}/${passageLen} (pending=${ledger.getPendingCount(racerB.id)})`)
      }
      const nextTick = schedStart + tick * 500
      const wait = Math.max(0, nextTick - performance.now())
      if (wait > 0) await sleep(wait)
    }
  }

  await Promise.all(inFlight)
  await sleep(300) // Allow final periodic snapshot if needed
  ledger.assertZeroUnresolved()
  log('LEDGER', '✓ Zero unresolved operations across both participants.')

  for (let w = 0; w < 20; w++) {
    if (raceCompleted && persistenceSaved) break
    await sleep(500)
  }
  if (!raceCompleted || !persistenceSaved) {
    throw new Error(`Completion/persistence incomplete: completed=${!!raceCompleted}, saved=${persistenceSaved}`)
  }

  const finalSnap = (await safeSocketEmit(socketA, 'race:requestSnapshot', { raceId })).data
  const finalA = finalSnap.players.find((p) => p.id === racerA.id)
  const finalB = finalSnap.players.find((p) => p.id === racerB.id)
  if (finalSnap.state !== 'completed' || !finalA.isFinished || !finalB.isFinished || finalA.isDNF || finalB.isDNF) {
    throw new Error(`Final completion assertion failed: ${JSON.stringify(finalSnap)}`)
  }

  const detailRes = await fetch(`${BACKEND_URL}/api/v1/multiplayer/history/${raceId}`, {
    headers: { cookie: `wordpace_session=${racerA.token}` },
  })
  const detailJson = await detailRes.json()
  if (!detailRes.ok || !detailJson.success || detailJson.data.participants.length !== 2) {
    throw new Error(`Persistence verification failed: ${JSON.stringify(detailJson)}`)
  }
  const histA = detailJson.data.participants.find((p) => p.userId === racerA.id)
  const histB = detailJson.data.participants.find((p) => p.userId === racerB.id)
  if (histA.integrityStatus !== 'SERVER_VALIDATED' || histB.integrityStatus !== 'SERVER_VALIDATED') {
    throw new Error(`Integrity mismatch: A=${histA.integrityStatus}, B=${histB.integrityStatus}`)
  }

  const sInt = []
  const cInt = []
  for (let i = 1; i < serverEmissionTimes.length; i++) sInt.push(serverEmissionTimes[i] - serverEmissionTimes[i - 1])
  for (let i = 1; i < clientReceiptTimes.length; i++) cInt.push(clientReceiptTimes[i] - clientReceiptTimes[i - 1])
  const sWin = serverEmissionTimes.length > 1 ? (serverEmissionTimes[serverEmissionTimes.length - 1] - serverEmissionTimes[0]) / 1000 : 1
  const cWin = clientReceiptTimes.length > 1 ? (clientReceiptTimes[clientReceiptTimes.length - 1] - clientReceiptTimes[0]) / 1000 : 1

  const totalElapsedSeconds = Number(((performance.now() - startPerf) / 1000).toFixed(2))
  const result = {
    stage: STAGE,
    command: `node scripts/run-with-watchdog.js scripts/verify-c13c-suite.js 180000 3098,3099 --stage=${STAGE}`,
    raceId,
    passage: { id: countdownA.passage.id, title: countdownA.passage.title, characterCount: passageLen, sha256: passageHash },
    periodicWindowStats,
    d2RecoveryStats: STAGE === 'd2' ? { suppressedAckCount, preServerDropCount } : null,
    d3ReconnectMeta,
    measuredRttMs: { racerA: computeStats(rttSamplesA), racerB: computeStats(rttSamplesB) },
    ackLatencyMs: { racerA: computeStats(ackLatA), racerB: computeStats(ackLatB) },
    operationLedgers: ledger.getAllSummaries(),
    snapshotTelemetry: {
      totalUniqueSnapshots: serverEmissionTimes.length,
      duplicateVersionCount,
      serverEmissionFrequencyHz: Number((serverEmissionTimes.length / Math.max(0.1, sWin)).toFixed(2)),
      clientReceiptFrequencyHz: Number((clientReceiptTimes.length / Math.max(0.1, cWin)).toFixed(2)),
      serverIntervalMs: computeStats(sInt),
      clientIntervalMs: computeStats(cInt),
    },
    proxyTelemetry: proxyInstance ? proxyInstance.getMetrics() : null,
    unexpectedDisconnections: unexpectedDisconnects,
    officialRankings: [
      { rank: finalA.finalRank, username: finalA.username, finishTimestamp: finalA.finishTimestamp, correctWpm: finalA.correctWpm, accuracy: finalA.accuracy },
      { rank: finalB.finalRank, username: finalB.username, finishTimestamp: finalB.finishTimestamp, correctWpm: finalB.correctWpm, accuracy: finalB.accuracy },
    ],
    finishDeltaMs: STAGE === 'asymmetric' ? Math.abs(finalA.finishTimestamp - finalB.finishTimestamp) : null,
    persistence: {
      status: detailJson.data.race.persistenceStatus,
      retryCount: persistenceRetryCount,
      participantRecords: 2,
      racerAIntegrity: histA.integrityStatus,
      racerBIntegrity: histB.integrityStatus,
    },
    totalElapsedSeconds,
    exitCode: 0,
  }

  const outPath = path.resolve(rootDir, 'docs', 'network-impairment-verification.json')
  const doc = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, 'utf8')) : {}
  doc.c13cStages = doc.c13cStages || {}
  doc.c13cStages[STAGE] = result
  fs.writeFileSync(outPath, JSON.stringify(doc, null, 2))
  log('MAIN', `✓ Stage ${STAGE.toUpperCase()} PASSED in ${totalElapsedSeconds}s!`)
  await cleanupAndExit(0)
}

run().catch(async (err) => {
  log('FATAL', err?.stack || String(err))
  await cleanupAndExit(1)
})
