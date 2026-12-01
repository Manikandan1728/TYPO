import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import { z } from 'zod'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
// Explicitly resolve server/.env relative to this file so it always loads regardless of working directory
dotenv.config({ path: path.resolve(__dirname, '../../.env') })
dotenv.config() // fallback to cwd if present

const normalizeOriginUrl = (value?: string): string | undefined => {
  if (!value) return undefined
  const trimmed = value.trim()
  if (!trimmed) return undefined
  return trimmed.replace(/\/+$/, '')
}

const renderExternalUrl = normalizeOriginUrl(process.env.RENDER_EXTERNAL_URL)
const defaultFrontendOrigin =
  normalizeOriginUrl(process.env.FRONTEND_ORIGIN) ||
  (process.env.NODE_ENV === 'production' && renderExternalUrl ? renderExternalUrl : 'http://localhost:5173')

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  HOST: z.string().default(process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1')),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  FRONTEND_ORIGIN: z.string().default(defaultFrontendOrigin),
  ALLOWED_ORIGINS: z.string().optional(), // Comma-separated list of allowed origins in production
  AI_PROVIDER: z.enum(['gemini', 'mock']).default('gemini'),
  AI_MODEL: z.string().default(process.env.GEMINI_MODEL || 'gemini-2.5-flash'),
  GEMINI_API_KEY: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z.string().default(process.env.GOOGLE_REDIRECT_URI || `${defaultFrontendOrigin}/auth/google/callback`),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().default(60),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60000),
  MAX_ESSAY_CHARS: z.coerce.number().default(20000),
  STORAGE_ENGINE: z.enum(['postgresql', 'memory']).optional(),
  ALLOW_IN_MEMORY_DB: z.enum(['true', 'false']).optional(),
  DATABASE_URL: z.string().optional(),
  DIRECT_URL: z.string().optional(),
  COOKIE_SECURE: z.enum(['true', 'false']).optional(),
  TRUST_PROXY: z.string().default(process.env.TRUST_PROXY ?? (process.env.NODE_ENV === 'production' ? '1' : '')), // e.g. "1", "loopback", "true"
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid server environment variables:', parsed.error.format())
  throw new Error('Server environment configuration validation failed.')
}

// Critical production safety assertions
if (parsed.data.NODE_ENV === 'production') {
  if (parsed.data.ALLOW_IN_MEMORY_DB === 'true' || parsed.data.STORAGE_ENGINE === 'memory') {
    throw new Error('FATAL SECURITY VIOLATION: In-memory persistence is strictly forbidden in production.')
  }
  if (!parsed.data.DATABASE_URL || !parsed.data.DATABASE_URL.startsWith('postgres')) {
    throw new Error('FATAL CONFIGURATION ERROR: DATABASE_URL must be a valid postgresql:// connection in production.')
  }
}

const parsedAllowedOrigins = [
  ...new Set(
    [
      normalizeOriginUrl(parsed.data.FRONTEND_ORIGIN),
      renderExternalUrl,
      ...(parsed.data.ALLOWED_ORIGINS
        ? parsed.data.ALLOWED_ORIGINS.split(',').map((o) => normalizeOriginUrl(o)).filter((o): o is string => Boolean(o))
        : []),
    ].filter((o): o is string => Boolean(o)),
  ),
]

export const config = {
  ...parsed.data,
  parsedAllowedOrigins,
  isGeminiConfigured: Boolean(parsed.data.GEMINI_API_KEY && parsed.data.GEMINI_API_KEY.trim().length > 0 && parsed.data.GEMINI_API_KEY !== 'your_gemini_api_key_here'),
  isGoogleAuthConfigured: Boolean(
    parsed.data.GOOGLE_CLIENT_ID &&
    parsed.data.GOOGLE_CLIENT_ID.trim().length > 0 &&
    parsed.data.GOOGLE_CLIENT_ID !== 'your_google_client_id_here' &&
    parsed.data.GOOGLE_CLIENT_SECRET &&
    parsed.data.GOOGLE_CLIENT_SECRET.trim().length > 0 &&
    parsed.data.GOOGLE_CLIENT_SECRET !== 'your_google_client_secret_here',
  ),
}
