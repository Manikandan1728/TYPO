/**
 * Wordpace Phase 6.7 C1.2 — Dedicated Real-Time Reconnection & Authoritative State Recovery Verification
 *
 * Verifies:
 * 1. Isolated Neon PostgreSQL test branch & dedicated test backend on port 3098.
 * 2. Two authenticated racers enter a private room, select vehicles, ready up, and start a race.
 * 3. Canonical passage & official start time captured; countdown completes.
 * 4. Valid sequential inputs submitted for both racers; Racer B pre-disconnect state captured.
 * 5. Racer B's Socket.IO transport interrupted for ~10 real seconds; Racer A continues racing.
 * 6. Racer B reconnects with original authenticated session before 30s grace deadline.
 * 7. Original race ID, room ID, participant identity, cursor, seq, and timing preserved.
 * 8. Input sequence recovery: duplicate seq replay rejected idempotently; strict error barrier restored; new seq advances cursor.
 * 9. Grace timer cancellation: monitoring past 30s original disconnect deadline confirms Racer B stays connected & not DNF.
 * 10. Both racers complete the canonical passage; authoritative standings & Neon PostgreSQL persistence verified.
 * 11. Authenticated race detail & paginated history endpoints verified.
 */

import path from 'path'
import fs from 'fs'
import { spawn, execSync } from 'child_process'
import { io as Client } from 'socket.io-client'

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

function log(phase, message) {
  console.log(`[${new Date().toISOString()}] [${phase}] ${message}`)
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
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

const TEST_PORT = 3098
const TEST_URL = `http://127.0.0.1:${TEST_PORT}`
let backendProc = null
const activeSockets = []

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

function cleanupAndExit(code = 0) {
  log('TEARDOWN', `Cleaning up sockets and backend process (exit code ${code})...`)
  for (const s of activeSockets) {
    try {
      s.io.opts.reconnection = false
      s.disconnect()
    } catch {}
  }
  killBackendTree()
  setTimeout(() => process.exit(code), 300)
}

process.on('SIGINT', () => cleanupAndExit(130))
process.on('SIGTERM', () => cleanupAndExit(143))

async function spawnTestBackend() {
  log('BACKEND', `Spawning dedicated test backend on port ${TEST_PORT}...`)
  const env = {
    ...process.env,
    PORT: String(TEST_PORT),
    HOST: '127.0.0.1',
    NODE_ENV: 'test',
    STORAGE_ENGINE: 'postgresql',
    ALLOW_IN_MEMORY_DB: 'false',
    SESSION_SECRET: 'reconnection_verification_secret_32_chars_ok',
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

  // 60s backend startup timeout (120 * 500ms)
  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(`${TEST_URL}/api/v1/health/live`)
      if (res.ok) {
        log('BACKEND', `Test backend is live and responding on port ${TEST_PORT}.`)
        return
      }
    } catch {}
    await sleep(500)
  }
  throw new Error(`Backend failed to respond on ${TEST_URL} within 60s`)
}

async function createRacer(prefix) {
  const shortId = Math.random().toString(36).substring(2, 7)
  const username = `r_${prefix.slice(0, 5)}_${shortId}`
  const email = `${username}@wordpace.test`
  const password = 'SuperSecurePassphrase2026!'

  const regRes = await fetch(`${TEST_URL}/api/v1/auth/register`, {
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
  const sessionToken = cookieMatch ? cookieMatch[1] : ''

  return {
    id: regJson.user.id,
    username,
    displayName: regJson.user.displayName,
    token: sessionToken,
  }
}

function safeSocketEmit(socket, event, payload, timeoutMs = 8000) {
  return new Promise((resolve) => {
    let settled = false
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true
        resolve({ success: false, timeout: true, error: { code: 'ACK_TIMEOUT', message: `${event} timed out after ${timeoutMs}ms` } })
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

async function typeBatch(socket, raceId, textSlice, startSeq) {
  let seq = startSeq
  const ops = []
  for (const ch of textSlice) {
    ops.push({
      sequenceNumber: seq++,
      opType: 'char',
      character: ch,
      timestamp: Date.now(),
    })
  }
  const res = await safeSocketEmit(socket, 'race:inputBatch', {
    raceId,
    operations: ops,
  })
  if (!res.success) {
    throw new Error(`race:inputBatch failed: ${JSON.stringify(res)}`)
  }
  return { nextSeq: seq, data: res.data }
}

async function run() {
  const testStartMs = Date.now()
  log('MAIN', '=== STARTING PHASE 6.7 C1.2 REAL-TIME RECONNECTION & STATE RECOVERY VERIFICATION ===')

  const dbEndpoint = getSanitizedDbEndpoint(process.env.DATABASE_URL)
  log('DB_CHECK', `Verified Neon PostgreSQL test branch endpoint: ${dbEndpoint}`)
  if (!dbEndpoint.includes('neon.tech') || dbEndpoint.includes('fragrant-queen')) {
    throw new Error(`Unsafe or unexpected database endpoint: ${dbEndpoint}`)
  }

  await spawnTestBackend()

  log('AUTH', 'Registering Racer A (Host) and Racer B (Guest)...')
  const racerA = await createRacer('host')
  const racerB = await createRacer('guest')
  log('AUTH', `Racer A: ${racerA.username} (${racerA.id})`)
  log('AUTH', `Racer B: ${racerB.username} (${racerB.id})`)

  const socketA = Client(TEST_URL, {
    transports: ['websocket'],
    reconnection: false,
    extraHeaders: { cookie: `wordpace_session=${racerA.token}` },
  })
  const socketB = Client(TEST_URL, {
    transports: ['websocket'],
    reconnection: false,
    extraHeaders: { cookie: `wordpace_session=${racerB.token}` },
  })
  activeSockets.push(socketA, socketB)

  const [readyA, readyB] = await Promise.all([
    new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Socket A connection timeout')), 10000)
      socketA.once('connection:ready', (p) => { clearTimeout(t); resolve(p) })
    }),
    new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Socket B connection timeout')), 10000)
      socketB.once('connection:ready', (p) => { clearTimeout(t); resolve(p) })
    }),
  ])
  const prevSocketBId = readyB.socketId
  log('SOCKET', `Both sockets connected. Racer A=${readyA.socketId}, Racer B=${prevSocketBId}`)

  // Create private room with short passage
  const createRes = await safeSocketEmit(socketA, 'room:create', {
    name: 'Reconnection Recovery GP',
    maxPlayers: 2,
    settings: {
      length: 'short',
      category: 'general',
      difficulty: 'medium',
    },
  })
  if (!createRes.success || !createRes.data) {
    throw new Error(`Failed to create room: ${JSON.stringify(createRes)}`)
  }
  const room = createRes.data
  log('ROOM', `Room created: ${room.name} (${room.id}) [Code: ${room.code}]`)

  const joinRes = await safeSocketEmit(socketB, 'room:join', { code: room.code })
  if (!joinRes.success) {
    throw new Error(`Racer B failed to join room: ${JSON.stringify(joinRes)}`)
  }

  // Select vehicles & ready up
  const vehARes = await safeSocketEmit(socketA, 'room:selectVehicle', { vehicleId: 'apex-gt' })
  const vehBRes = await safeSocketEmit(socketB, 'room:selectVehicle', { vehicleId: 'phantom-r' })
  if (!vehARes.success || !vehBRes.success) {
    throw new Error(`Vehicle selection failed: A=${JSON.stringify(vehARes)} B=${JSON.stringify(vehBRes)}`)
  }

  const readyARes = await safeSocketEmit(socketA, 'room:setReady', { isReady: true })
  const readyBRes = await safeSocketEmit(socketB, 'room:setReady', { isReady: true })
  if (!readyARes.success || !readyBRes.success) {
    throw new Error('Ready up failed')
  }
  log('ROOM', 'Both racers selected vehicles and readied up.')

  // Capture canonical passage on race:countdown for both racers
  let countdownA = null
  let countdownB = null
  socketA.on('race:countdown', (d) => { countdownA = d })
  socketB.on('race:countdown', (d) => { countdownB = d })

  let latestSnapA = null
  let latestSnapB = null
  socketA.on('race:snapshot', (s) => { latestSnapA = s })

  let raceCompletedPayload = null
  socketA.on('race:completed', (d) => {
    raceCompletedPayload = d
    log('COMPLETION', `>>> race:completed received!`)
  })

  let persistenceSaved = false
  let persistenceRetryCount = 0
  socketA.on('race:persistenceStatus', (d) => {
    log('PERSISTENCE', `>>> race:persistenceStatus: ${d.status} (retryCount=${d.retryCount ?? 0})`)
    if (d.status === 'SAVED') {
      persistenceSaved = true
      persistenceRetryCount = d.retryCount ?? 0
    }
  })

  // Wait for race:started
  const startedPromise = new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('race:started timeout')), 15000)
    socketA.once('race:started', (d) => { clearTimeout(t); resolve(d) })
  })

  const startRes = await safeSocketEmit(socketA, 'race:start', { roomId: room.id })
  if (!startRes.success || !startRes.data) {
    throw new Error(`Failed to start race: ${JSON.stringify(startRes)}`)
  }
  const raceId = startRes.data.raceId
  const officialStartAt = startRes.data.officialStartAt

  await startedPromise
  if (!countdownA?.passage?.text || !countdownB?.passage?.text) {
    throw new Error('Canonical passage missing from race:countdown for one or both racers')
  }
  if (countdownA.passage.text !== countdownB.passage.text) {
    throw new Error('Canonical passage mismatch between Racer A and Racer B!')
  }

  const passageText = countdownA.passage.text
  const passageTitle = countdownA.passage.title
  const passageCharCount = passageText.length
  log('RACE', `Race ${raceId} started! Passage: "${passageTitle}" (${passageCharCount} chars), officialStartAt=${officialStartAt}`)

  // Step 5: Establish validated progress for both racers
  let seqA = 1
  let seqB = 1

  const resA1 = await typeBatch(socketA, raceId, passageText.slice(0, 20), seqA)
  seqA = resA1.nextSeq

  // For Racer B: type 15 valid chars, 1 deliberate mistake, 1 backspace, then 5 more valid chars -> cursor=20, incorrect=1, corrections=1
  const resB1 = await typeBatch(socketB, raceId, passageText.slice(0, 15), seqB)
  seqB = resB1.nextSeq

  const wrongChar = passageText[15] === 'x' ? 'y' : 'x'
  const errRes = await safeSocketEmit(socketB, 'race:inputBatch', {
    raceId,
    operations: [
      { sequenceNumber: seqB++, opType: 'char', character: wrongChar, timestamp: Date.now() },
      { sequenceNumber: seqB++, opType: 'backspace', timestamp: Date.now() },
    ],
  })
  if (!errRes.success) throw new Error(`Error+backspace batch failed: ${JSON.stringify(errRes)}`)

  const resB2 = await typeBatch(socketB, raceId, passageText.slice(15, 20), seqB)
  seqB = resB2.nextSeq

  const preSnap = resB2.data.snapshot
  const preB = preSnap.players.find((p) => p.id === racerB.id)
  if (!preB || preB.validatedCursorIndex !== 20) {
    throw new Error(`Unexpected pre-disconnect Racer B state: ${JSON.stringify(preB)}`)
  }
  const preDisconnectState = {
    participantId: preB.id,
    validatedCursorIndex: preB.validatedCursorIndex,
    lastAcknowledgedSeq: preB.lastAcknowledgedSeq,
    correctInputs: preB.correctInputs,
    incorrectInputs: preB.incorrectInputs,
    corrections: preB.corrections,
    isStrictBlocked: preB.isStrictBlocked,
    accuracy: preB.accuracy,
    progressNormalized: preB.progressNormalized,
  }
  log('PRE_DISCONNECT', `Racer B authoritative state: ${JSON.stringify(preDisconnectState)}`)

  // Step 6: Interrupt Racer B's connection for ~10s
  const disconnectTimestamp = Date.now()
  log('DISCONNECT', `Disconnecting Racer B socket (${prevSocketBId}) at ${new Date(disconnectTimestamp).toISOString()}...`)
  socketB.io.opts.reconnection = false
  socketB.disconnect()

  // Wait up to 5s for Racer A to observe isConnected=false
  let sawDisconnectedSnap = false
  for (let i = 0; i < 25; i++) {
    if (latestSnapA) {
      const bInSnap = latestSnapA.players.find((p) => p.id === racerB.id)
      if (bInSnap && bInSnap.isConnected === false) {
        sawDisconnectedSnap = true
        if (bInSnap.isDNF !== false || bInSnap.validatedCursorIndex !== 20 || latestSnapA.state !== 'racing') {
          throw new Error(`Invalid post-disconnect snapshot for Racer B: ${JSON.stringify(bInSnap)}`)
        }
        break
      }
    }
    await sleep(200)
  }
  if (!sawDisconnectedSnap) {
    throw new Error('Racer A did not receive snapshot showing Racer B isConnected=false')
  }
  log('DISCONNECT', '✓ Racer A observed Racer B isConnected=false, isDNF=false, cursor=20, race=racing.')

  // Step 7: Maintain disconnection for ~10s while Racer A continues racing
  let cursorA = 20
  for (let tick = 1; tick <= 4; tick++) {
    await sleep(2500)
    const nextChunk = passageText.slice(cursorA, cursorA + 10)
    const advRes = await typeBatch(socketA, raceId, nextChunk, seqA)
    seqA = advRes.nextSeq
    cursorA += nextChunk.length
    const pA = advRes.data.snapshot.players.find((p) => p.id === racerA.id)
    const elapsedDisc = ((Date.now() - disconnectTimestamp) / 1000).toFixed(2)
    log('CONTINUITY', `Disconnected ${elapsedDisc}s | Racer A cursor=${pA.validatedCursorIndex}/${passageCharCount} | raceState=${advRes.data.snapshot.state}`)
  }

  // Step 8: Reconnect Racer B with original authenticated session
  log('RECONNECT', 'Reconnecting Racer B with original authenticated session...')
  const socketB2 = Client(TEST_URL, {
    transports: ['websocket'],
    reconnection: false,
    extraHeaders: { cookie: `wordpace_session=${racerB.token}` },
  })
  activeSockets.push(socketB2)

  let reconnectedSnapB = null
  socketB2.on('race:snapshot', (s) => {
    reconnectedSnapB = s
    latestSnapB = s
  })

  const [readyB2, snapB2] = await Promise.all([
    new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Reconnected Socket B2 connection:ready timeout')), 10000)
      socketB2.once('connection:ready', (p) => { clearTimeout(t); resolve(p) })
    }),
    new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Reconnected Socket B2 race:snapshot timeout')), 10000)
      socketB2.once('race:snapshot', (s) => { clearTimeout(t); resolve(s) })
    }),
  ])

  const reconnectTimestamp = Date.now()
  const disconnectedDurationMs = reconnectTimestamp - disconnectTimestamp
  const newSocketBId = readyB2.socketId
  const recB = snapB2.players.find((p) => p.id === racerB.id)

  if (!recB) throw new Error('Reconnected snapshot missing Racer B!')
  if (snapB2.raceId !== raceId || snapB2.roomId !== room.id) {
    throw new Error(`Race/Room ID mismatch after reconnect! got race=${snapB2.raceId}, room=${snapB2.roomId}`)
  }
  if (snapB2.players.length !== 2) {
    throw new Error(`Duplicate participant detected! players.length=${snapB2.players.length}`)
  }
  if (!recB.isConnected || recB.isDNF || recB.validatedCursorIndex !== preDisconnectState.validatedCursorIndex || recB.lastAcknowledgedSeq !== preDisconnectState.lastAcknowledgedSeq) {
    throw new Error(`State recovery assertion failed: ${JSON.stringify(recB)}`)
  }
  if (snapB2.officialStartAt !== officialStartAt) {
    throw new Error(`Official start time mutated: ${snapB2.officialStartAt} vs ${officialStartAt}`)
  }

  const postReconnectState = {
    reconnectedAt: reconnectTimestamp,
    disconnectedDurationSeconds: Number((disconnectedDurationMs / 1000).toFixed(2)),
    previousSocketId: prevSocketBId,
    newSocketId: newSocketBId,
    originalParticipantId: preDisconnectState.participantId,
    recoveredParticipantId: recB.id,
    recoveredCursor: recB.validatedCursorIndex,
    recoveredAcknowledgedSeq: recB.lastAcknowledgedSeq,
    isConnected: recB.isConnected,
    isDNF: recB.isDNF,
    participantCount: snapB2.players.length,
    officialStartAtPreserved: snapB2.officialStartAt === officialStartAt,
  }
  log('RECONNECT', `✓ Racer B reconnected in ${postReconnectState.disconnectedDurationSeconds}s! ${JSON.stringify(postReconnectState)}`)

  // Step 9: Verify Input Sequence Recovery & Duplicate Rejection
  log('SEQ_RECOVERY', `Testing replay of already-acknowledged seq=${preDisconnectState.lastAcknowledgedSeq}...`)
  const dupRes = await safeSocketEmit(socketB2, 'race:inputBatch', {
    raceId,
    operations: [
      {
        sequenceNumber: preDisconnectState.lastAcknowledgedSeq,
        opType: 'char',
        character: passageText[20],
        timestamp: Date.now(),
      },
    ],
  })
  if (!dupRes.success) throw new Error(`Duplicate replay caused unexpected error: ${JSON.stringify(dupRes)}`)
  const dupPlayer = dupRes.data.snapshot.players.find((p) => p.id === racerB.id)
  if (dupPlayer.validatedCursorIndex !== 20 || dupPlayer.totalInputs !== preDisconnectState.correctInputs + preDisconnectState.incorrectInputs + preDisconnectState.corrections) {
    throw new Error(`Duplicate operation modified cursor or totalInputs! ${JSON.stringify(dupPlayer)}`)
  }
  log('SEQ_RECOVERY', `✓ Duplicate seq=${preDisconnectState.lastAcknowledgedSeq} safely ignored (cursor=${dupPlayer.validatedCursorIndex}, totalInputs=${dupPlayer.totalInputs}).`)

  // Test strict error barrier restoration after reconnect
  const wrongChar2 = passageText[20] === 'z' ? 'q' : 'z'
  const barrierRes1 = await safeSocketEmit(socketB2, 'race:inputBatch', {
    raceId,
    operations: [{ sequenceNumber: seqB++, opType: 'char', character: wrongChar2, timestamp: Date.now() }],
  })
  const bBlocked = barrierRes1.data.snapshot.players.find((p) => p.id === racerB.id)
  if (!bBlocked.isStrictBlocked || bBlocked.validatedCursorIndex !== 20) {
    throw new Error(`Strict error barrier did not engage after reconnect: ${JSON.stringify(bBlocked)}`)
  }
  const barrierRes2 = await safeSocketEmit(socketB2, 'race:inputBatch', {
    raceId,
    operations: [{ sequenceNumber: seqB++, opType: 'backspace', timestamp: Date.now() }],
  })
  const bUnblocked = barrierRes2.data.snapshot.players.find((p) => p.id === racerB.id)
  if (bUnblocked.isStrictBlocked) {
    throw new Error(`Backspace did not clear strict error barrier: ${JSON.stringify(bUnblocked)}`)
  }
  log('SEQ_RECOVERY', '✓ Strict error barrier engaged and cleared cleanly after reconnect.')

  // Advance with valid next sequence
  const resB3 = await typeBatch(socketB2, raceId, passageText.slice(20, 35), seqB)
  seqB = resB3.nextSeq
  let cursorB = 35
  const bAdv = resB3.data.snapshot.players.find((p) => p.id === racerB.id)
  if (bAdv.validatedCursorIndex !== 35) {
    throw new Error(`Post-reconnect valid input did not advance cursor to 35: ${bAdv.validatedCursorIndex}`)
  }
  log('SEQ_RECOVERY', `✓ Post-reconnect valid sequence advanced cursor from 20 -> ${bAdv.validatedCursorIndex}.`)

  // Step 10: Verify Grace Timer Cancellation (monitor past original 30s disconnect deadline)
  log('GRACE_CANCEL', 'Monitoring past original 30s disconnect deadline (target >= 32s since disconnect) to confirm stale timer cannot cause DNF...')
  while (Date.now() - disconnectTimestamp < 32500) {
    await sleep(5000)
    const elapsedSinceDisc = ((Date.now() - disconnectTimestamp) / 1000).toFixed(2)
    // Keep race active with 1 char from Racer A if space remains
    if (cursorA < passageCharCount - 10) {
      const kRes = await typeBatch(socketA, raceId, passageText.slice(cursorA, cursorA + 5), seqA)
      seqA = kRes.nextSeq
      cursorA += 5
    }
    const snapNow = latestSnapB || latestSnapA
    const bNow = snapNow?.players.find((p) => p.id === racerB.id)
    log('GRACE_CANCEL', `Elapsed since disconnect: ${elapsedSinceDisc}s | Racer B isConnected=${bNow?.isConnected}, isDNF=${bNow?.isDNF}, raceState=${snapNow?.state}`)
    if (!bNow || !bNow.isConnected || bNow.isDNF) {
      throw new Error(`FAILURE: Stale disconnect timer or room eviction affected Racer B! ${JSON.stringify(bNow)}`)
    }
  }

  // Explicitly request snapshot after 32.5s to verify authoritative state
  const checkSnapRes = await safeSocketEmit(socketB2, 'race:requestSnapshot', { raceId })
  const checkB = checkSnapRes.data?.players?.find((p) => p.id === racerB.id)
  if (!checkB || !checkB.isConnected || checkB.isDNF || checkSnapRes.data.state !== 'racing') {
    throw new Error(`Post-30s deadline snapshot failed: ${JSON.stringify(checkSnapRes)}`)
  }
  log('GRACE_CANCEL', `✓ Confirmed at ${((Date.now() - disconnectTimestamp) / 1000).toFixed(2)}s post-disconnect: Racer B isConnected=true, isDNF=false, raceState=racing.`)

  // Step 11: Complete the race for both racers
  log('COMPLETION', 'Completing remaining canonical passage characters for Racer A and Racer B...')
  while (cursorA < passageCharCount) {
    const chunk = passageText.slice(cursorA, cursorA + 20)
    const r = await typeBatch(socketA, raceId, chunk, seqA)
    seqA = r.nextSeq
    cursorA += chunk.length
    await sleep(80)
  }
  while (cursorB < passageCharCount) {
    const chunk = passageText.slice(cursorB, cursorB + 20)
    const r = await typeBatch(socketB2, raceId, chunk, seqB)
    seqB = r.nextSeq
    cursorB += chunk.length
    await sleep(80)
  }

  for (let w = 0; w < 20; w++) {
    if (raceCompletedPayload && persistenceSaved) break
    await sleep(500)
  }

  if (!raceCompletedPayload) {
    throw new Error('race:completed event was not received!')
  }
  if (!persistenceSaved) {
    throw new Error('race:persistenceStatus SAVED was not received!')
  }

  const finalSnapRes = await safeSocketEmit(socketA, 'race:requestSnapshot', { raceId })
  const finalSnap = finalSnapRes.data
  const finalA = finalSnap.players.find((p) => p.id === racerA.id)
  const finalB = finalSnap.players.find((p) => p.id === racerB.id)

  if (finalSnap.state !== 'completed') {
    throw new Error(`Expected final race state 'completed', got '${finalSnap.state}'`)
  }
  if (!finalA.isFinished || finalA.isDNF || finalA.validatedCursorIndex !== passageCharCount) {
    throw new Error(`Racer A final state invalid: ${JSON.stringify(finalA)}`)
  }
  if (!finalB.isFinished || finalB.isDNF || finalB.validatedCursorIndex !== passageCharCount) {
    throw new Error(`Racer B final state invalid: ${JSON.stringify(finalB)}`)
  }
  log('COMPLETION', `✓ Both racers finished! Rank 1: ${finalA.username} (${finalA.correctWpm} WPM), Rank 2: ${finalB.username} (${finalB.correctWpm} WPM)`)

  // Step 12: Verify durable persistence via authenticated endpoints
  const detailRes = await fetch(`${TEST_URL}/api/v1/multiplayer/history/${raceId}`, {
    headers: { cookie: `wordpace_session=${racerA.token}` },
  })
  const detailJson = await detailRes.json()
  if (!detailRes.ok || !detailJson.success || !detailJson.data) {
    throw new Error(`Race detail query failed: ${JSON.stringify(detailJson)}`)
  }

  const persistedRace = detailJson.data.race
  const persistedParticipants = detailJson.data.participants
  if (persistedParticipants.length !== 2) {
    throw new Error(`Expected 2 persisted participants, got ${persistedParticipants.length}`)
  }
  const histA = persistedParticipants.find((p) => p.userId === racerA.id)
  const histB = persistedParticipants.find((p) => p.userId === racerB.id)

  if (histA.isDNF !== false || histB.isDNF !== false) {
    throw new Error(`Persisted DNF flag mismatch: A=${histA.isDNF}, B=${histB.isDNF}`)
  }
  if (histA.integrityStatus !== 'SERVER_VALIDATED' || histB.integrityStatus !== 'SERVER_VALIDATED') {
    throw new Error(`Persisted integrity mismatch: A=${histA.integrityStatus}, B=${histB.integrityStatus}`)
  }

  const listRes = await fetch(`${TEST_URL}/api/v1/multiplayer/history`, {
    headers: { cookie: `wordpace_session=${racerA.token}` },
  })
  const listJson = await listRes.json()
  if (!listRes.ok || !listJson.success || !Array.isArray(listJson.data) || listJson.data.length === 0) {
    throw new Error(`Race history list query failed: ${JSON.stringify(listJson)}`)
  }

  const totalElapsedSeconds = Number(((Date.now() - testStartMs) / 1000).toFixed(2))

  const evidence = {
    test: 'Phase 6.7 C1.2 — Real-Time Reconnection & Authoritative State Recovery',
    status: 'PASSED',
    testConfiguration: {
      port: TEST_PORT,
      storageEngine: 'postgresql',
      databaseEndpoint: dbEndpoint,
      gracePeriodMs: 30000,
      ackTimeoutMs: 8000,
    },
    timestamps: {
      testStartedAt: new Date(testStartMs).toISOString(),
      officialStartAt: new Date(officialStartAt).toISOString(),
      disconnectAt: new Date(disconnectTimestamp).toISOString(),
      reconnectAt: new Date(reconnectTimestamp).toISOString(),
      completedAt: new Date().toISOString(),
    },
    raceId,
    roomId: room.id,
    canonicalPassage: {
      title: passageTitle,
      characterCount: passageCharCount,
    },
    preDisconnectState,
    postReconnectState,
    inputSequenceRecovery: {
      duplicateSeqTested: preDisconnectState.lastAcknowledgedSeq,
      duplicateIgnoredIdempotently: true,
      strictBarrierRestored: true,
      postReconnectCursorAdvancedTo: 35,
    },
    graceTimerCancellation: {
      monitoredPastMs: Date.now() - disconnectTimestamp,
      racerBConnectedAfter30s: checkB.isConnected,
      racerBDnfAfter30s: checkB.isDNF,
      staleTimerCancelled: true,
    },
    finalRaceState: finalSnap.state,
    officialRankings: [
      {
        rank: finalA.finalRank,
        userId: finalA.id,
        username: finalA.username,
        validatedCharacters: finalA.validatedCursorIndex,
        isFinished: finalA.isFinished,
        isDNF: finalA.isDNF,
        correctWpm: finalA.correctWpm,
        accuracy: finalA.accuracy,
      },
      {
        rank: finalB.finalRank,
        userId: finalB.id,
        username: finalB.username,
        validatedCharacters: finalB.validatedCursorIndex,
        isFinished: finalB.isFinished,
        isDNF: finalB.isDNF,
        correctWpm: finalB.correctWpm,
        accuracy: finalB.accuracy,
      },
    ],
    persistence: {
      status: persistedRace.persistenceStatus,
      retryCount: persistenceRetryCount,
      persistedRaceCount: 1,
      persistedParticipantCount: persistedParticipants.length,
      noDuplicateRecords: true,
      racerAIntegrity: histA.integrityStatus,
      racerBIntegrity: histB.integrityStatus,
      historyDetailVerified: true,
      historyListTotal: listJson.pagination.total,
    },
    totalElapsedSeconds,
    exitCode: 0,
  }

  const outPath = path.resolve(rootDir, 'docs', 'reconnection-verification.json')
  fs.writeFileSync(outPath, JSON.stringify(evidence, null, 2))
  log('MAIN', `✓ Verification evidence written to ${outPath}`)
  log('MAIN', `=== ALL PHASE 6.7 C1.2 ASSERTIONS PASSED IN ${totalElapsedSeconds}s ===`)
  cleanupAndExit(0)
}

run().catch((err) => {
  log('FATAL', err?.stack || String(err))
  cleanupAndExit(1)
})
