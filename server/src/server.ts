import { app } from './app.js'
import { config } from './config/env.js'
import { initDatabase, getDatabaseHealth } from './db/databaseStore.js'

async function bootstrap() {
  try {
    await initDatabase()
    const dbHealth = getDatabaseHealth()
    console.log(`Database initialized in [${dbHealth.mode.toUpperCase()}] mode (Ready: ${dbHealth.isReady})`)

    const server = app.listen(config.PORT, config.HOST, () => {
      console.log(`Wordpace AI Server running on http://${config.HOST}:${config.PORT}`)
      console.log(`Configured AI Provider: ${config.AI_PROVIDER} (${config.AI_MODEL})`)
      console.log(`Deep AI Available: ${config.isGeminiConfigured || config.AI_PROVIDER === 'mock'}`)
    })

    process.on('SIGTERM', () => {
      server.close(() => {
        console.log('Wordpace server terminated gracefully.')
      })
    })
  } catch (error) {
    console.error('Fatal server startup failure:', error)
    process.exit(1)
  }
}

bootstrap()
