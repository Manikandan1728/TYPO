/**
 * Generalized Independent Parent Watchdog Runner (Multi-Port Aware)
 *
 * Usage: node scripts/run-with-watchdog.js <scriptPath> [timeoutMs=220000] [ports=3098] [...extraArgs]
 *
 * - Supports comma-separated ports (e.g. "3098,3099")
 * - Verifies all test ports are free prior to launch
 * - Enforces a hard external deadline
 * - Terminates owned Windows/Unix process trees on timeout or signal
 * - Verifies all test ports are cleanly released after exit
 * - Propagates child exit code (or 124 on timeout)
 */

import { spawn, execSync } from 'child_process'
import path from 'path'
import http from 'http'

const rootDir = process.cwd()
const argScript = process.argv[2]
if (!argScript) {
  console.error('Usage: node scripts/run-with-watchdog.js <scriptPath> [timeoutMs] [ports] [...extraArgs]')
  process.exit(2)
}

const targetScript = path.resolve(rootDir, argScript)
const MAX_TIMEOUT_MS = Number(process.argv[3] || 220000)
const TEST_PORTS = String(process.argv[4] || '3098')
  .split(',')
  .map((p) => Number(p.trim()))
  .filter((p) => Number.isFinite(p) && p > 0)
const extraArgs = process.argv.slice(5)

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

async function verifyAllPortsFree() {
  const results = {}
  for (const port of TEST_PORTS) {
    results[port] = await verifyPortFree(port)
  }
  return results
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
  log(`Verifying ports [${TEST_PORTS.join(', ')}] are available before test launch...`)
  const preCheck = await verifyAllPortsFree()
  for (const [port, free] of Object.entries(preCheck)) {
    log(`Port ${port} pre-launch free=${free}`)
  }

  log(`Spawning child test: node ${targetScript} ${extraArgs.join(' ')} (hard deadline: ${MAX_TIMEOUT_MS}ms)`)
  const child = spawn('node', [targetScript, ...extraArgs], {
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
        const postTimeout = await verifyAllPortsFree()
        log(`Ports released after timeout cleanup: ${JSON.stringify(postTimeout)}`)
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
      const postExit = await verifyAllPortsFree()
      log(`Ports clean verification: ${JSON.stringify(postExit)}`)
      process.exit(code ?? 0)
    }, 1000)
  })
}

main()
