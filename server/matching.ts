import type { Preferences } from '../src/preferences'

const points = { academics: 30, tuition: 15, living: 15, language: 25, oneBelow: 12, country: 15 }

export type Criteria = {
  field: string | null
  country: string
  language: string | null
  level: string | null
  tuitionEur: number | null
  monthlyLivingEur: number | null
  minGpa: number | null
  scale: string | null
  requiresNmt: boolean | null
  minNmt: number | null
  exam: string | null
}

type Criterion = 'academics' | 'tuition' | 'living' | 'language' | 'country'
type Warning = { criterion: Criterion, kind: 'unknown' | 'unmet', message: string }

export function matchProgramme(student: Preferences, programme: Criteria) {
  if (student.field !== programme.field) return null
  const warnings: Warning[] = []
  const unknown = (criterion: Criterion, detail: string) =>
    warnings.push({ criterion, kind: 'unknown', message: 'Потрібно уточнити. ' + detail })
  const unmet = (criterion: Criterion, message: string) =>
    warnings.push({ criterion, kind: 'unmet', message })

  const { minGpa, scale, minNmt, requiresNmt, exam } = programme
  const needsNmt = requiresNmt || exam === 'nmt_required' || minNmt !== null
  if (minGpa !== null) {
    if ((student.gradingScale ?? 'ua_12') !== 'ua_12' || scale !== 'ua_12' || minGpa < 1 || minGpa > 12) unknown('academics', 'Шкала оцінок несумісна.')
    else if (student.schoolGpa < minGpa) unmet('academics', `Мінімальний бал ${minGpa}, у тебе ${student.schoolGpa}.`)
  } else if (!needsNmt || exam === 'school_grades_only') {
    unknown('academics', 'Немає підтвердженого порога оцінок.')
  }
  if (needsNmt) {
    if (minNmt === null || minNmt < 100 || minNmt > 200 || requiresNmt === false) {
      unknown('academics', 'Не визначено однозначних вимог до НМТ.')
    } else if (student.nmtScore === null) unknown('academics', 'Немає твого результату НМТ.')
    else if (student.nmtScore < minNmt) unmet('academics', `Потрібно ${minNmt} балів НМТ, у тебе ${student.nmtScore}.`)
  }
  if (exam && !['none', 'school_grades_only', 'nmt_required'].includes(exam)) {
    unknown('academics', 'Потрібно перевірити додаткові вступні випробування.')
  } else if (!exam && requiresNmt === null && minNmt === null) {
    unknown('academics', 'Умови вступних випробувань не підтверджено.')
  }
  const academics = warnings.length ? 0 : points.academics

  function budget(key: 'tuition' | 'living', cost: number | null, limit: number) {
    const label = key === 'tuition' ? 'Навчання за рік' : 'Проживання за місяць'
    if (cost === null || !Number.isFinite(cost) || cost < 0) unknown(key, label + ' у євро невідоме.')
    else if (cost > limit) unmet(key, `${label} коштує ${cost} €, твій бюджет ${limit} €.`)
    else return points[key]
    return 0
  }

  const tuition = budget('tuition', programme.tuitionEur, student.maxTuitionEur)
  const living = budget('living', programme.monthlyLivingEur, student.monthlyLivingBudgetEur)
  const cefr = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
  const required = cefr.indexOf(programme.level ?? '')
  const skill = (student.languages ?? { [student.language]: student.level })[programme.language ?? '']
  const gap = required - cefr.indexOf(skill)
  let language = 0
  if (!programme.language || required < 0) unknown('language', 'Мову або потрібний рівень не підтверджено.')
  else if (!skill) unmet('language', 'Мова навчання відрізняється від обраної.')
  else if (gap <= 0) language = points.language
  else {
    if (gap === 1) language = points.oneBelow
    unmet('language', `Потрібен рівень ${programme.level}, у тебе ${skill}.`)
  }

  const targets = student.targetCountries ?? (student.country ? [student.country] : [])
  const country = !targets.length || targets.includes(programme.country) ? points.country : 0
  if (!country) unmet('country', 'Програма в іншій країні.')
  const breakdown = { academics, tuition, living, language, country }
  const uncertain = new Set(warnings.filter(w => w.kind === 'unknown').map(w => w.criterion))
  for (const w of warnings) if (w.kind === 'unmet') uncertain.delete(w.criterion)
  const unassessed = [...uncertain].reduce((sum, key) => sum + points[key], 0)
  return { score: academics + tuition + living + language + country, breakdown, warnings, unassessed }
}
