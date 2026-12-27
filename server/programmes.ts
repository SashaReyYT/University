import { Prisma } from '@prisma/client'
import { getDatabase } from './db.js'
import type { Preferences } from '../src/preferences.js'
import { matchProgramme } from './matching.js'

const pageSize = 6
const verified = {
  status: 'VERIFIED',
  sources: { some: { status: 'VERIFIED', verifiedAt: { not: null } } },
} as const

function currentRequirements() {
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  return { ...verified, academicYear: { gte: today.getUTCFullYear() }, applicationDeadline: { gte: today } }
}

export function published(rules = currentRequirements()) {
  return { ...verified, university: verified, requirements: { some: rules } }
}

export async function filterOptions(questionnaire = false, bachelor = false) {
  const db = getDatabase()
  const undergraduate = questionnaire || bachelor
  const programs = { some: { ...published(), degreeLevel: undergraduate ? 'bachelor' : undefined } }
  const options = { select: { code: true, name: true }, orderBy: { name: 'asc' } } as const
  const [countries, fields, languages, specialties, universities, stats] = await Promise.all([
    db.country.findMany({ ...options, where: { universities: { some: { programs } } } }),
    db.field.findMany({ ...options, where: undergraduate ? {} : { programs } }),
    db.language.findMany({ ...options, where: questionnaire ? { code: { not: 'uk' } } : { programs } }),
    undergraduate ? db.program.groupBy({ by: ['fieldOfStudy', 'subField'], where: programs.some, _count: true }) : [],
    questionnaire ? [] : db.university.findMany({
      where: { programs }, orderBy: options.orderBy,
      select: { name: true, _count: { select: { programs: { where: programs.some } } } },
    }),
    undergraduate ? [] : db.$queryRaw<{ questionnaires: number }[]>`
      SELECT ((SELECT count(*) FROM university_archive.completions)
            + (SELECT count(*) FROM "StudentProfile"))::int AS questionnaires`,
  ])
  const ukraineDirectoryOnly = questionnaire && !countries.some(c => c.code === 'UA')
  if (ukraineDirectoryOnly) countries.unshift({ code: 'UA', name: 'Україна' })
  return { questionnaires: stats[0]?.questionnaires, countries, ukraineDirectoryOnly, fields, languages, specialties, universities: universities.map(u => u.name),
    total: universities.reduce((sum, u) => sum + u._count.programs, 0) }
}

type Filters = { countries: string[], field: string, language: string, maxFee: number | null, savedBy?: string }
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
  deadline: string | null
  field: string | null
  subField: string | null
  country: string
  languageCode: string | null
  level: string | null
  living: Prisma.Decimal | null
  minGpa: Prisma.Decimal | null
  scale: string | null
  requiresNmt: boolean | null
  minNmt: number | null
  exam: string | null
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

export async function listProgrammes(
  page: number, query: string, filters: Filters, sort: keyof typeof orders | 'match', student: Preferences | null,
) {
  const { countries, field, language, maxFee } = filters
  const conditions = [
    Prisma.sql`p.status = 'VERIFIED' AND u.status = 'VERIFIED'`,
    Prisma.sql`EXISTS (SELECT 1 FROM evidence WHERE "programId" = p.id)`,
    Prisma.sql`EXISTS (SELECT 1 FROM evidence WHERE "universityId" = u.id)`,
  ]
  if (countries.length) conditions.push(Prisma.sql`u."countryCode" IN (${Prisma.join(countries)})`)
  if (field) conditions.push(Prisma.sql`p."fieldOfStudy" = ${field}`)
  if (filters.savedBy) conditions.push(Prisma.sql`EXISTS (
    SELECT 1 FROM "Favourite" f WHERE f."programId" = p.id AND f."ownerId" = ${filters.savedBy}::uuid
  )`)
  if (student) conditions.push(Prisma.sql`p."fieldOfStudy" = ${student.field} AND p."degreeLevel" = 'bachelor'`)
  if (language) conditions.push(Prisma.sql`p."languageCode" = ${language}`)
  if (query) {
    const pattern = '%' + query.replace(/[\\%_]/g, '\\$&') + '%'
    conditions.push(Prisma.sql`(
      p.title ILIKE ${pattern} OR p."titleUk" ILIKE ${pattern} OR p."nativeTitle" ILIKE ${pattern}
      OR u.name ILIKE ${pattern} OR u."nativeName" ILIKE ${pattern} OR u.city ILIKE ${pattern})`)
  }
  if (maxFee !== null) conditions.push(Prisma.sql`fee.currency = 'EUR' AND fee.amount <= ${maxFee}`)

  const rules = currentRequirements()
  const catalog = Prisma.sql`
    WITH evidence AS (
      SELECT "programId", "universityId", "requirementId" FROM "DataSource"
      WHERE status = 'VERIFIED' AND "verifiedAt" IS NOT NULL
    ), fees AS (
      SELECT DISTINCT ON (r."programId") r."programId", r."academicYear" AS year,
        CASE WHEN count(*) = 1 THEN min(r.id) END AS "ruleId",
        CASE WHEN count(*) = 1 AND (min(r."tuitionPerYear") > 0 OR
          (max(r."feeConditions") IS NULL AND bool_or(r."freeIfStudiedInLocalLanguage") IS NOT TRUE))
          THEN min(r."tuitionPerYear") END AS amount, min(r.currency) AS currency
      FROM "Requirement" r
      WHERE r.status = 'VERIFIED' AND r."academicYear" >= ${rules.academicYear.gte}
        AND r."applicationDeadline" >= ${rules.applicationDeadline.gte.toISOString().slice(0, 10)}::date
        AND EXISTS (SELECT 1 FROM evidence WHERE "requirementId" = r.id)
      GROUP BY r."programId", r."academicYear"
      ORDER BY r."programId", r."academicYear" DESC
    )
    SELECT p.id, coalesce(p."titleUk", p.title) AS title, p."durationMonths",
      l.name AS language, u.name, u.city, fee.amount, fee.currency, fee.year,
      to_char(r."applicationDeadline", 'YYYY-MM-DD') AS deadline,
      p."fieldOfStudy" AS field, p."subField", u."countryCode" AS country,
      coalesce(r."languageCode", p."languageCode") AS "languageCode", r."minLanguageLevel" AS level,
      u."avgLivingCostEurPerMonth" AS living, r."minGpaRequired" AS "minGpa", r."gradingScale" AS scale,
      r."requiresNMT" AS "requiresNmt", r."minNmtScore" AS "minNmt", r."admissionsExamType" AS exam
    FROM "Program" p JOIN "University" u ON u.id = p."universityId"
    LEFT JOIN "Language" l ON l.code = p."languageCode"
    JOIN fees fee ON fee."programId" = p.id
    LEFT JOIN "Requirement" r ON r.id = fee."ruleId"
    WHERE ${Prisma.join(conditions, ' AND ')}
  `
  const db = getDatabase()
  const offset = (page - 1) * pageSize
  const order = sort === 'match' ? Prisma.sql`p.id` : Prisma.sql`${orders[sort]}, p.id`
  const limit = student || filters.savedBy ? Prisma.empty : Prisma.sql`LIMIT ${pageSize} OFFSET ${offset}`
  const rowsQuery = db.$queryRaw<Row[]>`${catalog} ORDER BY ${order} ${limit}`
  const [rows, counts] = student || filters.savedBy ? [await rowsQuery, null] as const : await db.$transaction([
    rowsQuery,
    db.$queryRaw<{ total: number }[]>`SELECT count(*)::int AS total FROM (${catalog}) results`,
  ], { isolationLevel: 'RepeatableRead' })
  const interests = student?.subInterests
  const exact = interests?.length ? rows.filter(row => row.subField && interests.includes(row.subField)) : rows
  const related = !exact.length && rows.length > 0
  const results = (related ? rows : exact).map(row => {
    const { id, title, durationMonths, language, name, city, amount, currency, year } = row
    const fit = student ? matchProgramme(student, {
      field: row.field, country: row.country, language: row.languageCode, level: row.level,
      tuitionEur: currency === 'EUR' ? amount?.toNumber() ?? null : null,
      monthlyLivingEur: row.living?.toNumber() ?? null,
      minGpa: row.minGpa?.toNumber() ?? null, scale: row.scale, requiresNmt: row.requiresNmt,
      minNmt: row.minNmt, exam: row.exam,
    }) : null
    return {
      id, title, durationMonths, language, deadline: row.deadline, university: { name, city },
      fee: amount != null && currency && year ? { amount: amount.toNumber(), currency, year } : null,
      score: fit?.score, fit: fit ?? undefined,
    }
  })
  if (sort === 'match') results.sort((a, b) => b.score! - a.score!)
  const total = counts?.[0].total ?? results.length
  const items = student ? results.slice(offset, offset + pageSize) : results
  return { total, items, related, hasMore: offset + items.length < total }
}

export type ProgrammePage = Awaited<ReturnType<typeof listProgrammes>>
export type FilterOptions = Awaited<ReturnType<typeof filterOptions>>

const sources = {
  where: verified.sources.some,
  select: { sourceUrl: true, verifiedAt: true },
  orderBy: { verifiedAt: 'desc' },
} as const

export async function getProgramme(id: string) {
  const rules = currentRequirements()
  const record = await getDatabase().program.findFirst({
    where: { id, ...published(rules) },
    select: {
      title: true, titleUk: true, studyMode: true, degreeLevel: true, durationMonths: true, sources,
      field: { select: { name: true } },
      language: { select: { name: true } },
      university: { select: {
        website: true,
        name: true, city: true, country: { select: { name: true } }, avgLivingCostEurPerMonth: true,
        dormitoryAvailable: true, dormCostEurPerMonth: true, sources,
      } },
      requirements: {
        where: rules,
        orderBy: [{ academicYear: 'desc' }, { applicantCategory: 'asc' }],
        select: {
          academicYear: true, applicantCategory: true, tuitionPerYear: true, currency: true,
          feeConditions: true, freeIfStudiedInLocalLanguage: true, applicationOpens: true, applicationDeadline: true,
          admissionsExamType: true, requiresNMT: true, minNmtScore: true, minGpaRequired: true,
          gradingScale: true, acceptsSat: true, minSatScore: true, minLanguageLevel: true,
          language: { select: { name: true } }, notes: true, sources,
        },
      },
    },
  })
  if (!record) return null
  const links = (items: typeof record.sources) => items.flatMap(({ sourceUrl, verifiedAt }) =>
    verifiedAt && /^https?:\/\//i.test(sourceUrl) ? [{ url: sourceUrl, date: verifiedAt.toISOString() }] : [])
  const { university } = record
  return {
    title: record.titleUk ?? record.title, studyMode: record.studyMode,
    degree: record.degreeLevel, months: record.durationMonths, field: record.field?.name,
    language: record.language?.name, sources: links(record.sources),
    university: {
      name: university.name, website: university.website, dormitory: university.dormitoryAvailable,
      city: university.city, country: university.country.name, living: university.avgLivingCostEurPerMonth?.toNumber(),
      monthlyCost: university.dormCostEurPerMonth?.toNumber(), sources: links(university.sources),
    },
    requirements: record.requirements.map(rule => ({
      ...rule, language: rule.language?.name, sources: links(rule.sources),
      tuitionPerYear: rule.tuitionPerYear?.toNumber(), minGpaRequired: rule.minGpaRequired?.toNumber(),
      applicationOpens: rule.applicationOpens?.toISOString(),
      applicationDeadline: rule.applicationDeadline?.toISOString(),
    })),
  }
}

export type ProgrammeInfo = NonNullable<Awaited<ReturnType<typeof getProgramme>>>
