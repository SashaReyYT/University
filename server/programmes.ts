import type { Prisma } from '@prisma/client'
import { getDatabase } from './db.js'

const pageSize = 6
const verified = {
  status: 'VERIFIED',
  sources: { some: { status: 'VERIFIED', verifiedAt: { not: null } } },
} as const

export async function listProgrammes(page: number, query: string) {
  const db = getDatabase()
  const where: Prisma.ProgramWhereInput = { ...verified, university: verified }
  if (query) {
    // PostgreSQL ILIKE treats %, _ and backslash as pattern syntax.
    const text = { contains: query.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' } as const
    where.OR = [
      { title: text }, { titleUk: text }, { nativeTitle: text },
      { university: { name: text } },
      { university: { nativeName: text } },
      { university: { city: text } },
    ]
  }
  const [total, rows] = await db.$transaction([
    db.program.count({ where }),
    db.program.findMany({
      where,
      orderBy: [{ title: 'asc' }, { id: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true, title: true, titleUk: true, durationMonths: true,
        language: { select: { name: true } },
        university: { select: { name: true, city: true } },
        requirements: {
          where: { ...verified, academicYear: { gte: new Date().getUTCFullYear() } },
          orderBy: [{ academicYear: 'desc' }, { applicantCategory: 'asc' }],
          take: 2,
          select: { academicYear: true, tuitionPerYear: true, currency: true },
        },
      },
    }),
  ], { isolationLevel: 'RepeatableRead' })

  const items = rows.map(({ title, titleUk, language, requirements, ...row }) => {
    const [latest, other] = requirements
    // Не обираємо довільний тариф серед кількох категорій одного набору.
    const fee = latest?.tuitionPerYear != null && latest.currency && latest.academicYear !== other?.academicYear
      ? { amount: latest.tuitionPerYear.toNumber(), currency: latest.currency, year: latest.academicYear }
      : null
    return { ...row, title: titleUk ?? title, language: language?.name ?? null, fee }
  })
  return { total, items, hasMore: page * pageSize < total }
}

export type ProgrammePage = Awaited<ReturnType<typeof listProgrammes>>
