import type { IncomingMessage } from 'node:http'
import { z } from 'zod'
import { domesticOnly, hasSubjectGrades, levels, stages, type Preferences } from '../src/preferences.js'

const key = z.string().regex(/^[\w.-]{1,100}$/)
const money = z.number().min(0).max(9999999999.99)
const grade = z.number().min(1).max(12)
const preferences = z.strictObject({
  educationStage: z.enum(Object.keys(stages) as Preferences['educationStage'][]),
  targetCountries: z.array(z.string().regex(/^[A-Z]{2}$/)).max(60).optional(),
  languages: z.record(z.string().regex(/^[a-z]{2,3}$/), z.enum(levels)).optional(),
  subInterests: z.array(z.union([key, z.string().startsWith('uaTitle:').max(320)])).max(30).optional(),
  subjectGrades: z.record(key, grade),
  schoolGpa: grade.nullable(),
  nmtScore: z.int().min(100).max(200).nullable().default(null),
  field: key,
  country: z.string().regex(/^[A-Z]{2}$/).nullable(),
  language: key,
  level: z.enum(levels),
  maxTuitionEur: money,
  monthlyLivingBudgetEur: money,
}).refine(p => domesticOnly(p) || (p.schoolGpa !== null && hasSubjectGrades(p))).refine(p => !p.languages || p.languages[p.language] === p.level)

export async function readPreferences(request: IncomingMessage): Promise<Preferences | null> {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') return null
  try {
    let body: unknown = 'body' in request ? request.body : undefined
    if (body === undefined) {
      let json = ''
      for await (const chunk of request) {
        json += chunk
        if (json.length > 4096) return null
      }
      body = json
    }
    const result = preferences.safeParse(typeof body === 'string' ? JSON.parse(body) : body)
    return result.success ? result.data : null
  } catch {
    return null
  }
}
