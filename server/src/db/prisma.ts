import dotenv from 'dotenv'
import { PrismaClient } from '@prisma/client'

// Ensure environment variables are loaded before PrismaClient initializes
if (!process.env.DATABASE_URL) {
  dotenv.config()
}

// PrismaClient singleton
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
