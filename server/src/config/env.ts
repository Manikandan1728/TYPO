import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  HOST: z.string().default('127.0.0.1'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  FRONTEND_ORIGIN: z.string().default('http://localhost:5173'),
  AI_PROVIDER: z.enum(['gemini', 'mock']).default('gemini'),
  AI_MODEL: z.string().default('gemini-2.5-flash'),
  GEMINI_API_KEY: z.string().optional(),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().default(60),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60000),
  MAX_ESSAY_CHARS: z.coerce.number().default(20000),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid server environment variables:', parsed.error.format())
  throw new Error('Server environment configuration validation failed.')
}

export const config = {
  ...parsed.data,
  isGeminiConfigured: Boolean(parsed.data.GEMINI_API_KEY && parsed.data.GEMINI_API_KEY.trim().length > 0 && parsed.data.GEMINI_API_KEY !== 'your_gemini_api_key_here'),
}
