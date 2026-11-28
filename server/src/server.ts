import http from 'http'
import { app } from './app.js'
import { config } from './config/env.js'
import { initDatabase, getDatabaseHealth } from './db/databaseStore.js'
import { createSocketServer } from './modules/multiplayer/services/socketServer.js'
import { connectionManager } from './modules/multiplayer/services/connectionManager.js'
import { roomManager } from './modules/multiplayer/rooms/roomManager.js'
import { raceManager } from './modules/multiplayer/races/raceManager.js'

async function bootstrap() {
  try {
    await initDatabase()
    const dbHealth = getDatabaseHealth()
    console.log(`Database initialized in [${dbHealth.mode.toUpperCase()}] mode (Ready: ${dbHealth.isReady})`)

    const httpServer = http.createServer(app)
    const io = createSocketServer(httpServer)

    httpServer.listen(config.PORT, config.HOST, () => {
      console.log(`Wordpace Server (HTTP + Socket.IO) running on http://${config.HOST}:${config.PORT}`)
      console.log(`Configured AI Provider: ${config.AI_PROVIDER} (${config.AI_MODEL})`)
      console.log(`Deep AI Available: ${config.isGeminiConfigured || config.AI_PROVIDER === 'mock'}`)
    })

    const gracefulShutdown = () => {
      console.log('Initiating graceful server shutdown...')
      connectionManager.shutdown()
      roomManager.shutdown()
      raceManager.shutdown()
      io.close(() => {
        httpServer.close(async () => {
          try {
            const { prisma } = await import('./db/prisma.js')
            await prisma.$disconnect()
          } catch {}
          console.log('Wordpace server terminated gracefully.')
          process.exit(0)
        })
      })
    }

    process.on('SIGTERM', gracefulShutdown)
    process.on('SIGINT', gracefulShutdown)
  } catch (error) {
    console.error('Fatal server startup failure:', error)
    process.exit(1)
  }
}

bootstrap()
