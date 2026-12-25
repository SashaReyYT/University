import { getDatabase } from './db.js'
import { published } from './programmes.js'

export async function favouriteIds(ownerId: string) {
  const rows = await getDatabase().favourite.findMany({
    where: { ownerId }, select: { programId: true },
    orderBy: [{ savedAt: 'desc' }, { programId: 'asc' }],
  })
  return rows.map(row => row.programId)
}

export async function changeFavourite(ownerId: string, programId: string, save: boolean) {
  const db = getDatabase()
  const pair = { ownerId, programId }
  if (save) {
    const exists = await db.program.findFirst({ where: { id: programId, ...published() }, select: { id: true } })
    if (!exists) return false
    await db.favourite.createMany({ data: [pair], skipDuplicates: true })
  } else {
    await db.favourite.deleteMany({ where: pair })
  }
  return true
}
