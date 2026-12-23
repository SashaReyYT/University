import { PrismaClient } from '@prisma/client'

let client: PrismaClient | undefined

export function getDatabase() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required')
  return client ??= new PrismaClient()
}
