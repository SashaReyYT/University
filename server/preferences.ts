import type { IncomingMessage } from 'node:http'
import { z } from 'zod'
import { levels, stages, degrees, scales, sat, type Preferences } from '../src/preferences.js'

const key = z.string().regex(/^[\w.-]{1,100}$/)
const money = z.number().min(0).max(9999999999.99)
const keys = <T extends object>(values: T) => z.enum(Object.keys(values) as (keyof T & string)[])
const preferences = z.strictObject({
  educationStage: keys(stages),
  degreeLevel: keys(degrees).optional(),
  targetCountries: z.array(z.string().regex(/^[A-Z]{2}$/)).max(60).optional(),
  languages: z.record(z.string().regex(/^[a-z]{2,3}$/), z.enum(levels)).optional(),
  subInterests: z.array(key).max(30).optional(),
  gradingScale: keys(scales).optional(),
  subjectGrades: z.record(key, z.number()).optional(),
  satStatus: keys(sat).optional(),
  satScore: z.int().min(400).max(1600).nullish(),
  schoolGpa: z.number(),
  nmtScore: z.int().min(100).max(200).nullable(),
  field: key,
  country: z.string().regex(/^[A-Z]{2}$/).nullable(),
  language: key,
  level: z.enum(levels),
  maxTuitionEur: money,
  monthlyLivingBudgetEur: money,
}).refine(p => {
  const [, min, max] = scales[p.gradingScale ?? 'ua_12']
  return [p.schoolGpa, ...Object.values(p.subjectGrades ?? {})].every(n => n >= min && n <= max)
    && (!p.languages || p.languages[p.language] === p.level)
    && (p.satStatus === 'not_taken' || !p.satStatus ? p.satScore == null : p.satScore != null)
})

export async function readPreferences(request: IncomingMessage): Promise<Preferences | null> {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') return null
  try {
    // Vercel parses JSON before dispatch. Vite passes the original stream.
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
