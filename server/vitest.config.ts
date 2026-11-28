import { defineConfig } from 'vitest/config'
import path from 'path'
import dotenv from 'dotenv'

// Load isolated test environment variables
const currentDir = import.meta.dirname || process.cwd()
dotenv.config({ path: path.resolve(currentDir, '.env.test') })

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    testTimeout: 25000,
  },
})
