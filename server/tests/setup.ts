import dotenv from 'dotenv'
import path from 'path'

// Ensure .env.test is loaded for all backend tests
dotenv.config({ path: path.resolve(__dirname, '../.env.test') })

// Enforce test configuration
process.env.NODE_ENV = 'test'
process.env.VITEST = 'true'
process.env.STORAGE_ENGINE = 'postgresql'
process.env.ALLOW_IN_MEMORY_DB = 'false'
process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'super_secret_test_session_secret_32_chars_long'
