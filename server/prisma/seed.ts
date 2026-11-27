// Development seed script for Wordpace database
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding Wordpace development database...')
  // Verification check
  const userCount = await prisma.user.count()
  console.log(`Database currently has ${userCount} users.`)
}

main()
  .catch((e) => {
    console.error('Seed error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
