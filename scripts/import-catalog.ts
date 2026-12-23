import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parse } from 'csv-parse/sync'
import { Prisma } from '@prisma/client'
import type { z } from 'zod'
import { getDatabase } from '../server/db.ts'
import { universities, programs, requirements } from './rows.ts'

const [folder, flag, ...rest] = process.argv.slice(2)
if (!folder || folder.startsWith('-') || rest.length || (flag && flag !== '--apply')) {
  console.error('npm run import -- <папка> [--apply]')
  process.exit(1)
}
const apply = flag === '--apply'
const report = { added: 0, changed: 0, unchanged: 0, rejected: 0 }
const errors: string[] = []

async function read<T extends z.ZodType>(name: string, schema: T) {
  const input = await readFile(join(folder, name + '.csv'), 'utf8')
  const records: string[][] = parse(input, { bom: true, skip_empty_lines: true, trim: true })
  const [headers, ...lines] = records
  if (!headers || headers.some(key => !key) || new Set(headers).size !== headers.length) {
    throw new Error('Некоректний заголовок ' + name)
  }
  return lines.flatMap((values, index) => {
    const reject = (reason: string) => errors.push(name + ' #' + (index + 2) + ' — ' + reason)
    const result = schema.safeParse(Object.fromEntries(headers.map((key, i) =>
      [key, values[i].trim().replace(/\s+/g, ' ')])))
    if (result.success) return [{ row: result.data as z.output<T>, reject }]
    reject(result.error.issues.map(i => i.path.join('.') + ' ' + i.message).join(', '))
    return []
  })
}

function differs(current: Record<string, unknown>, next: Record<string, unknown>) {
  return Object.entries(next).some(([key, value]) => {
    const old = current[key]
    if (old instanceof Prisma.Decimal && typeof value === 'number') return !old.equals(value)
    return old instanceof Date && value instanceof Date ? +old !== +value : old !== value
  })
}

async function run() {
  const schools = await read('universities', universities)
  const courses = await read('programs', programs)
  const rules = await read('requirements', requirements)
  const db = getDatabase()
  await db.$transaction(async tx => {
    const accepted = new Set<string>()
    type Evidence = { sourceUrl: string, verifiedAt: Date, status: 'DRAFT' | 'VERIFIED' | 'CONFLICT' }

    async function save(
      key: string, current: Record<string, unknown> | null,
      data: Record<string, unknown>, source: Evidence,
      write: () => Promise<{ id: string }>, reject: (reason: string) => void,
    ) {
      if (accepted.has(key)) return reject('Повтор ключа у файлі')
      const id = 'csv:' + key
      const previous = await tx.dataSource.findUnique({ where: { id } })
      const evidence = { ...source, evidenceFor: key.split(':')[0],
        academicYear: typeof data.academicYear === 'number' ? data.academicYear : null }
      accepted.add(key)
      if (current && previous && !differs(current, data) && !differs(previous, evidence)) {
        report.unchanged++
        return
      }
      report[current ? 'changed' : 'added']++
      if (!apply) return
      const target = await write()
      const relation = key.startsWith('university:') ? { universityId: target.id }
        : key.startsWith('program:') ? { programId: target.id } : { requirementId: target.id }
      await tx.dataSource.upsert({ where: { id }, create: { id, ...relation, ...evidence }, update: evidence })
    }

    for (const { row, reject } of schools) {
      const { country, sourceUrl, verifiedAt, ...data } = row
      const where = { id: data.id }
      const current = await tx.university.findUnique({ where })
      await save('university:' + data.id, current, data, { sourceUrl, verifiedAt, status: data.status }, async () => {
        const code = data.countryCode
        await tx.country.upsert({ where: { code }, create: { code, name: country }, update: {} })
        return tx.university.upsert({ where, create: data, update: data })
      }, reject)
    }

    for (const { row, reject } of courses) {
      const { fieldName, language, sourceUrl, verifiedAt, ...data } = row
      if (!accepted.has('university:' + data.universityId) &&
          !await tx.university.findUnique({ where: { id: data.universityId } })) {
        reject('Невідомий університет')
        continue
      }
      const where = { id: data.id }
      const current = await tx.program.findUnique({ where })
      if (current && current.universityId !== data.universityId) {
        reject('Ключ програми належить іншому університету')
        continue
      }
      await save('program:' + data.id, current, data, { sourceUrl, verifiedAt, status: data.status }, async () => {
        const field = { code: data.fieldOfStudy, name: fieldName }
        const lang = { code: data.languageCode, name: language }
        await tx.field.upsert({ where: { code: field.code }, create: field, update: {} })
        await tx.language.upsert({ where: { code: lang.code }, create: lang, update: {} })
        return tx.program.upsert({ where, create: data, update: data })
      }, reject)
    }

    for (const { row, reject } of rules) {
      const { sourceUrl, verifiedAt, ...data } = row
      const { programId, academicYear, applicantCategory } = data
      if (!accepted.has('program:' + programId) && !await tx.program.findUnique({ where: { id: programId } })) {
        reject('Невідома програма')
        continue
      }
      const where = { programId_academicYear_applicantCategory: { programId, academicYear, applicantCategory } }
      const current = await tx.requirement.findUnique({ where })
      const key = ['requirement', programId, academicYear, applicantCategory].join(':')
      await save(key, current, data, { sourceUrl, verifiedAt, status: data.status },
        () => tx.requirement.upsert({ where, create: data, update: data }), reject)
    }
  }, { isolationLevel: 'Serializable', timeout: 120_000 })
  report.rejected = errors.length
  console.log(apply ? 'Імпорт' : 'Попередній перегляд', report)
  for (const message of errors) console.warn(message)
}

run().catch(error => {
  console.error('Імпорт скасовано.', error.code ?? error.message)
  process.exitCode = 1
}).finally(async () => {
  if (process.env.DATABASE_URL) await getDatabase().$disconnect()
})
