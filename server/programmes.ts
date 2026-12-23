import { Prisma } from '@prisma/client'
import { getDatabase } from './db.js'

const pageSize = 6
const verified = {
  status: 'VERIFIED',
  sources: { some: { status: 'VERIFIED', verifiedAt: { not: null } } },
} as const

export async function filterOptions() {
  const db = getDatabase()
  const published = { ...verified, university: verified }
  const options = { select: { code: true, name: true }, orderBy: { name: 'asc' } } as const
  const [countries, fields, languages] = await Promise.all([
    db.country.findMany({ ...options, where: { universities: { some: {
      ...verified, programs: { some: verified },
    } } } }),
    db.field.findMany({ ...options, where: { programs: { some: published } } }),
    db.language.findMany({ ...options, where: { programs: { some: published } } }),
  ])
  return { countries, fields, languages }
}

type Filters = { countries: string[], field: string, language: string, maxFee: number | null }
type Row = {
  id: string
  title: string
  durationMonths: number | null
  language: string | null
  name: string
  city: string | null
  amount: Prisma.Decimal | null
  currency: string | null
  year: number | null
}

const euroFee = Prisma.sql`CASE WHEN fee.currency = 'EUR' THEN fee.amount END`
const orders = {
  name: Prisma.sql`title ASC`,
  'name-desc': Prisma.sql`title DESC`,
  tuition: Prisma.sql`${euroFee} ASC NULLS LAST, fee.amount IS NULL`,
  'tuition-desc': Prisma.sql`${euroFee} DESC NULLS LAST, fee.amount IS NULL`,
}

export function isSort(value: string): value is keyof typeof orders {
  return Object.hasOwn(orders, value)
}

export async function listProgrammes(page: number, query: string, filters: Filters, sort: keyof typeof orders) {
  const { countries, field, language, maxFee } = filters
  const conditions = [
    Prisma.sql`p.status = 'VERIFIED' AND u.status = 'VERIFIED'`,
    Prisma.sql`EXISTS (SELECT 1 FROM evidence WHERE "programId" = p.id)`,
    Prisma.sql`EXISTS (SELECT 1 FROM evidence WHERE "universityId" = u.id)`,
  ]
  if (countries.length) conditions.push(Prisma.sql`u."countryCode" IN (${Prisma.join(countries)})`)
  if (field) conditions.push(Prisma.sql`p."fieldOfStudy" = ${field}`)
  if (language) conditions.push(Prisma.sql`p."languageCode" = ${language}`)
  if (query) {
    const pattern = '%' + query.replace(/[\\%_]/g, '\\$&') + '%'
    conditions.push(Prisma.sql`(
      p.title ILIKE ${pattern} OR p."titleUk" ILIKE ${pattern} OR p."nativeTitle" ILIKE ${pattern}
      OR u.name ILIKE ${pattern} OR u."nativeName" ILIKE ${pattern} OR u.city ILIKE ${pattern})`)
  }
  if (maxFee !== null) conditions.push(Prisma.sql`fee.currency = 'EUR' AND fee.amount <= ${maxFee}`)

  // Resolve one verified price before filtering, counting and pagination.
  const catalog = Prisma.sql`
    WITH evidence AS (
      SELECT "programId", "universityId", "requirementId" FROM "DataSource"
      WHERE status = 'VERIFIED' AND "verifiedAt" IS NOT NULL
    ), fees AS (
      SELECT DISTINCT ON (r."programId") r."programId", r."academicYear" AS year,
        CASE WHEN count(*) = 1 AND (min(r."tuitionPerYear") > 0 OR
          (max(r."feeConditions") IS NULL AND bool_or(r."freeIfStudiedInLocalLanguage") IS NOT TRUE))
          THEN min(r."tuitionPerYear") END AS amount, min(r.currency) AS currency
      FROM "Requirement" r
      WHERE r.status = 'VERIFIED' AND r."academicYear" >= ${new Date().getUTCFullYear()}
        AND EXISTS (SELECT 1 FROM evidence WHERE "requirementId" = r.id)
      GROUP BY r."programId", r."academicYear"
      ORDER BY r."programId", r."academicYear" DESC
    )
    SELECT p.id, coalesce(p."titleUk", p.title) AS title, p."durationMonths",
      l.name AS language, u.name, u.city, fee.amount, fee.currency, fee.year
    FROM "Program" p JOIN "University" u ON u.id = p."universityId"
    LEFT JOIN "Language" l ON l.code = p."languageCode"
    LEFT JOIN fees fee ON fee."programId" = p.id
    WHERE ${Prisma.join(conditions, ' AND ')}
  `
  const db = getDatabase()
  const [[{ total }], rows] = await db.$transaction([
    db.$queryRaw<{ total: number }[]>`SELECT count(*)::int AS total FROM (${catalog}) results`,
    db.$queryRaw<Row[]>`${catalog} ORDER BY ${orders[sort]}, p.id LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
  ], { isolationLevel: 'RepeatableRead' })
  const items = rows.map(({ name, city, amount, currency, year, ...row }) => ({
    ...row, university: { name, city },
    fee: amount != null && currency && year ? { amount: amount.toNumber(), currency, year } : null,
  }))
  return { total, items, hasMore: page * pageSize < total }
}

export type ProgrammePage = Awaited<ReturnType<typeof listProgrammes>>
export type FilterOptions = Awaited<ReturnType<typeof filterOptions>>
