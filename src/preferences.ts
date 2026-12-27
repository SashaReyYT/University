import topics from './interests.json' with { type: 'json' }

export const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
export const stages = { grade_9: '9 клас', grade_10: '10 клас', grade_11: '11 клас' }

export type Preferences = {
  educationStage: keyof typeof stages
  targetCountries?: string[]
  languages?: Record<string, typeof levels[number]>
  subInterests?: string[]
  subjectGrades: Record<string, number>
  schoolGpa: number | null
  nmtScore: number | null
  field: string
  country: string | null
  language: string
  level: typeof levels[number]
  maxTuitionEur: number
  monthlyLivingBudgetEur: number
}

export const draftKey = 'questionnaire-v3'

export type Draft = { step: number, answers: Partial<Preferences> }

export function hasSubjectGrades({ field, subjectGrades }: Partial<Preferences>) {
  if (!field || !Object.hasOwn(topics, field) || !subjectGrades) return false
  const keys = Object.keys(topics[field as keyof typeof topics].subjects)
  return keys.length === Object.keys(subjectGrades).length && keys.every(key => {
    const grade = subjectGrades[key]
    return Number.isFinite(grade) && grade >= 1 && grade <= 12
  })
}

export function domesticOnly(a: Partial<Preferences>) {
  return a.targetCountries?.length === 1 && a.targetCountries[0] === 'UA' && a.subInterests?.[0]?.startsWith('ua.') === true
}

export function readDraft(saved: Draft | null): Draft {
  const empty = { step: 0, answers: {} }
  if (!saved) return empty
  const { step, answers: a } = saved
  if (!a || typeof a !== 'object' || Array.isArray(a) || !Number.isInteger(step) || step < 0) return empty
  if ([a.targetCountries, a.subInterests].some(list => list != null && !Array.isArray(list))) return empty
  const languages = Object.entries(a.languages ?? {}).filter(([code]) => code !== 'uk')
  if (languages.some(([code, level]) => !/^[a-z]{2,3}$/.test(code) || !levels.includes(level))) return empty
  const complete = [
    !!a.educationStage && Object.hasOwn(stages, a.educationStage),
    true,
    languages.length > 0,
    !!a.field && Object.hasOwn(topics, a.field),
    domesticOnly(a) || (Number.isFinite(a.schoolGpa) && hasSubjectGrades(a)),
    Number.isFinite(a.maxTuitionEur) && Number.isFinite(a.monthlyLivingBudgetEur),
  ]
  if (step > complete.length) return empty
  const missing = complete.slice(0, step).indexOf(false)
  return { step: missing < 0 ? step : missing, answers: a.languages ? { ...a, languages: Object.fromEntries(languages) } : a }
}
