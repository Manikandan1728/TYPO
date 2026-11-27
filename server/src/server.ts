import { app } from './app.js'
import { config } from './config/env.js'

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
