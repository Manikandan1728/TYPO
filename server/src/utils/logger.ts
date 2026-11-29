/**
 * server/src/utils/logger.ts
 * Structured JSON Logger for TYPO Production & Operations.
 * Redacts sensitive credentials, tokens, passwords, and private essay content.
 */

import { config } from '../config/env.js'

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
}

const currentLevelThreshold = LOG_LEVELS[config.LOG_LEVEL as LogLevel] || LOG_LEVELS.info

function sanitizeMeta(meta?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!meta) return undefined
  const sanitized: Record<string, unknown> = {}

  for (const [key, val] of Object.entries(meta)) {
    const lower = key.toLowerCase()
    if (
      lower.includes('password') ||
      lower.includes('token') ||
      lower.includes('secret') ||
      lower.includes('cookie') ||
      lower.includes('authorization') ||
      lower.includes('essaycontent') ||
      lower.includes('essaytext')
    ) {
      sanitized[key] = '[REDACTED]'
    } else if (val instanceof Error) {
      sanitized[key] = {
        name: val.name,
        message: val.message,
        stack: config.NODE_ENV !== 'production' ? val.stack : undefined,
      }
    } else {
      sanitized[key] = val
    }
  }

  return sanitized
}

export function log(level: LogLevel, subsystem: string, message: string, meta?: Record<string, unknown>): void {
  if (LOG_LEVELS[level] < currentLevelThreshold) return

  const payload = {
    timestamp: new Date().toISOString(),
    level: level.toUpperCase(),
    subsystem,
    message,
    ...sanitizeMeta(meta),
  }

  if (level === 'error') {
    console.error(JSON.stringify(payload))
  } else if (level === 'warn') {
    console.warn(JSON.stringify(payload))
  } else {
    console.log(JSON.stringify(payload))
  }
}

export const logger = {
  debug: (subsystem: string, msg: string, meta?: Record<string, unknown>) => log('debug', subsystem, msg, meta),
  info: (subsystem: string, msg: string, meta?: Record<string, unknown>) => log('info', subsystem, msg, meta),
  warn: (subsystem: string, msg: string, meta?: Record<string, unknown>) => log('warn', subsystem, msg, meta),
  error: (subsystem: string, msg: string, meta?: Record<string, unknown>) => log('error', subsystem, msg, meta),
}
