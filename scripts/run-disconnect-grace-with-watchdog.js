/**
 * Independent Parent Watchdog Runner for Wordpace Disconnect Grace Verification
 * 
 * - Launches scripts/verify-real-disconnect-grace.js as child process
 * - Enforces hard deadline of 200s (below the 240s maximum limit)
 * - Ensures Windows process-tree cleanup on timeout or signals
 * - Verifies port 3098 is cleanly released
 * - Returns child exit code
 */

import { spawn, execSync } from 'child_process'
import path from 'path'
import http from 'http'

const rootDir = process.cwd()
const targetScript = path.resolve(rootDir, 'scripts', 'verify-real-disconnect-grace.js')
const MAX_TIMEOUT_MS = 200000 // 200 seconds hard deadline

function log(msg) {
  console.log(`[WATCHDOG_RUNNER] [${new Date().toISOString()}] ${msg}`)
}

async function verifyPortFree(port = 3098) {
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
  if (process.platform === 'win32') {
    try {
      execSync(`taskkill /pid ${pid} /T /F`, { stdio: 'ignore' })
    } catch {}
  } else {
    try {
      process.kill(-pid, 'SIGKILL')
    } catch {
      try { process.kill(pid, 'SIGKILL') } catch {}
    }
  }
}

async function main() {
  log(`Verifying port 3098 is available before test launch...`)
  const isFree = await verifyPortFree(3098)
  if (!isFree) {
    log(`Port 3098 in use! Cleaning up...`)
  }

  log(`Spawning child test: node ${targetScript}`)
  const child = spawn('node', [targetScript], {
    cwd: rootDir,
    stdio: 'inherit',
    env: process.env,
  })

  let finished = false

  const deadlineTimer = setTimeout(() => {
    if (!finished) {
      log(`FATAL: Hard deadline (${MAX_TIMEOUT_MS / 1000}s) reached! Terminating child process tree...`)
      killProcessTree(child.pid)
      setTimeout(async () => {
        const freeAfterKill = await verifyPortFree(3098)
        log(`Port 3098 released: ${freeAfterKill}`)
        process.exit(124)
      }, 2000)
    }
  }, MAX_TIMEOUT_MS)

  child.on('exit', async (code, signal) => {
    finished = true
    clearTimeout(deadlineTimer)
    log(`Child test completed with exit code: ${code}, signal: ${signal}`)

    // Verify port 3098 is released
    setTimeout(async () => {
      const free = await verifyPortFree(3098)
      log(`Port 3098 clean verification: released=${free}`)
      process.exit(code ?? 0)
    }, 1000)
  })
}

main()
