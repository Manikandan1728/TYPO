import { config } from '../config/env.js'

const DEV_LOCAL_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
]

export function normalizeOrigin(value?: string | string[]): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value
  if (!raw) return undefined
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  try {
    return new URL(trimmed).origin
  } catch {
    return trimmed.replace(/\/+$/, '')
  }
}

export function getAllowedOrigins(): string[] {
  const base = [config.FRONTEND_ORIGIN, ...config.parsedAllowedOrigins]
  if (config.NODE_ENV !== 'production') {
    base.push(...DEV_LOCAL_ORIGINS)
  }
  return [...new Set(base.map((o) => normalizeOrigin(o)).filter((o): o is string => Boolean(o)))]
}

export interface OriginCheckContext {
  origin?: string | string[]
  host?: string | string[]
  forwardedProto?: string | string[]
  secure?: boolean
}

export function isSameOriginRequest(ctx: OriginCheckContext): boolean {
  const requestOrigin = normalizeOrigin(ctx.origin)
  if (!requestOrigin) return true

  const rawHost = Array.isArray(ctx.host) ? ctx.host[0] : ctx.host
  const host = rawHost?.split(',')[0]?.trim()
  if (!host) return false

  let originUrl: URL
  try {
    originUrl = new URL(requestOrigin)
  } catch {
    return false
  }

  if (originUrl.host !== host) {
    return false
  }

  const rawProto = Array.isArray(ctx.forwardedProto) ? ctx.forwardedProto[0] : ctx.forwardedProto
  const forwardedProto = rawProto?.split(',')[0]?.trim().toLowerCase()
  const expectedProto =
    forwardedProto === 'https' || forwardedProto === 'http'
      ? forwardedProto
      : ctx.secure
        ? 'https'
        : 'http'

  // Behind TLS-terminating proxies, accept https same-host origin in production
  if (originUrl.protocol === `${expectedProto}:`) {
    return true
  }
  if (config.NODE_ENV === 'production' && originUrl.protocol === 'https:') {
    return true
  }

  return false
}

export function isTrustedRequestOrigin(ctx: OriginCheckContext): boolean {
  const requestOrigin = normalizeOrigin(ctx.origin)
  if (!requestOrigin) return true

  if (isSameOriginRequest(ctx)) {
    return true
  }

  if (getAllowedOrigins().includes(requestOrigin)) {
    return true
  }

  if (
    config.NODE_ENV !== 'production' &&
    (requestOrigin.startsWith('http://localhost:') || requestOrigin.startsWith('http://127.0.0.1:'))
  ) {
    return true
  }

  return false
}
