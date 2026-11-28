/**
 * Harmless Deliberately Stalled Child Process for Watchdog Timeout Verification.
 * Does NOT touch any database or multiplayer server.
 */
console.log('[STALL_TEST] Deliberately sleeping for 60s to test watchdog deadline...')
setInterval(() => {
  // Keep event loop alive harmlessly
}, 1000)
