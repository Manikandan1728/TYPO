/**
 * Generalized Independent Parent Watchdog Runner
 *
 * Usage: node scripts/run-with-watchdog.js <scriptPath> [timeoutMs=220000] [port=3098]
 *
 * - Launches the target script as a child process
 * - Enforces a hard external deadline
 * - Terminates owned Windows/Unix process trees on timeout or signal
 * - Verifies test port release
 * - Propagates child exit code (or 124 on timeout)
 */

import { spawn, execSync } from 'child_process'
import path from 'path'
import http from 'http'

const rootDir = process.cwd()
const argScript = process.argv[2]
if (!argScript) {
  console.error('Usage: node scripts/run-with-watchdog.js <scriptPath> [timeoutMs] [port]')
  process.exit(2)
}

const targetScript = path.resolve(rootDir, argScript)
const MAX_TIMEOUT_MS = Number(process.argv[3] || 220000)
const TEST_PORT = Number(process.argv[4] || 3098)

function log(msg) {
  console.log(`[WATCHDOG_RUNNER] [${new Date().toISOString()}] ${msg}`)
}

async function verifyPortFree(port) {
  return new Promise((resolve) => {
    const s = http.createServer()
    s.once('error', () => resolve(false))
    s.once('listening', () => {
      s.close(() => resolve(true))
    })
    s.listen(port, '127.0.0.1')
  })
}

function killProcessTree(pid) {
  if (!pid) return
  if (process.platform === 'win32') {
    try {
      execSync(`taskkill /pid ${pid} /T /F`, { stdio: 'ignore' })
    } catch {}
  } else {
    try {
      process.kill(-pid, 'SIGKILL')
    } catch {
      try {
        process.kill(pid, 'SIGKILL')
      } catch {}
    }
  }
}

async function main() {
  const startMs = Date.now()
  log(`Verifying port ${TEST_PORT} is available before test launch...`)
  const isFree = await verifyPortFree(TEST_PORT)
  if (!isFree) {
    log(`WARNING: Port ${TEST_PORT} reported busy prior to launch.`)
  } else {
    log(`Port ${TEST_PORT} is free.`)
  }

  log(`Spawning child test: node ${targetScript} (hard deadline: ${MAX_TIMEOUT_MS}ms)`)
  const child = spawn('node', [targetScript], {
    cwd: rootDir,
    stdio: 'inherit',
    env: process.env,
  })

  let finished = false

  const cleanupOnSignal = (sig) => {
    if (!finished) {
      log(`Received ${sig}; terminating child PID ${child.pid}...`)
      killProcessTree(child.pid)
      process.exit(143)
    }
  }
  process.on('SIGINT', () => cleanupOnSignal('SIGINT'))
  process.on('SIGTERM', () => cleanupOnSignal('SIGTERM'))

  const deadlineTimer = setTimeout(() => {
    if (!finished) {
      finished = true
      const elapsed = ((Date.now() - startMs) / 1000).toFixed(2)
      log(`FATAL: Hard deadline (${MAX_TIMEOUT_MS}ms) reached after ${elapsed}s! Terminating child PID ${child.pid} process tree...`)
      killProcessTree(child.pid)
      setTimeout(async () => {
        const freeAfterKill = await verifyPortFree(TEST_PORT)
        log(`Port ${TEST_PORT} released after timeout cleanup: ${freeAfterKill}`)
        process.exit(124)
      }, 1000)
    }
  }, MAX_TIMEOUT_MS)

  child.on('exit', async (code, signal) => {
    if (finished) return
    finished = true
    clearTimeout(deadlineTimer)
    const elapsed = ((Date.now() - startMs) / 1000).toFixed(2)
    log(`Child test completed in ${elapsed}s with exit code: ${code}, signal: ${signal}`)

    setTimeout(async () => {
      const free = await verifyPortFree(TEST_PORT)
      log(`Port ${TEST_PORT} clean verification: released=${free}`)
      process.exit(code ?? 0)
    }, 1000)
  })
}

main()
