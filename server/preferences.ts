import type { IncomingMessage } from 'node:http'
import { z } from 'zod'
import { levels, type Preferences } from '../src/preferences.js'

const key = z.string().regex(/^[\w.-]{1,100}$/)
const money = z.number().min(0).max(9999999999.99)
const preferences = z.strictObject({
  educationStage: z.enum(['grade_10', 'grade_11', 'school_graduate']),
  schoolGpa: z.number().min(1).max(12),
  nmtScore: z.int().min(100).max(200).nullable(),
  field: key,
  country: z.string().regex(/^[A-Z]{2}$/).nullable(),
  language: key,
  level: z.enum(levels),
  maxTuitionEur: money,
  monthlyLivingBudgetEur: money,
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
