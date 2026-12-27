import { getDatabase } from './db.js'
import { stages, type Preferences } from '../src/preferences.js'

export function clearProfile(ownerId: string) {
  return getDatabase().studentProfile.deleteMany({ where: { ownerId } })
}

export async function saveProfile(ownerId: string, answers: Preferences) {
  const { country, field, language, level, languages, targetCountries, ...values } = answers
  const data = {
    ...values, gradingScale: 'ua_12', degreeLevel: 'bachelor', fieldOfStudy: field,
    subjectGrades: values.subjectGrades ?? {}, satStatus: null, satScore: null,
    languages: Object.entries(languages ?? { [language]: level }).map(([language, level]) => ({ language, level })),
    targetCountries: targetCountries ?? (country ? [country] : []),
  }
  await getDatabase().studentProfile.upsert({
    where: { ownerId }, create: { ownerId, ...data }, update: data,
  })
}

export async function loadProfile(ownerId: string): Promise<Preferences | 'outdated' | null> {
  const row = await getDatabase().studentProfile.findUnique({ where: { ownerId } })
  if (!row) return null
  if (!Object.hasOwn(stages, row.educationStage ?? '') || row.gradingScale !== 'ua_12' ||
      (row.degreeLevel && row.degreeLevel !== 'bachelor')) return 'outdated'
  const skills = row.languages as { language: string, level: Preferences['level'] }[]
  return {
    educationStage: row.educationStage as Preferences['educationStage'],
    field: row.fieldOfStudy!, country: (row.targetCountries as string[])[0] ?? null,
    schoolGpa: row.schoolGpa?.toNumber() ?? null, nmtScore: row.nmtScore,
    maxTuitionEur: row.maxTuitionEur!.toNumber(),
    monthlyLivingBudgetEur: row.monthlyLivingBudgetEur!.toNumber(),
    ...skills[0], languages: Object.fromEntries(skills.map(s => [s.language, s.level])),
    targetCountries: row.targetCountries as string[],
    subInterests: (row.subInterests ?? []) as string[], subjectGrades: (row.subjectGrades ?? {}) as Record<string, number>,
  }
}
