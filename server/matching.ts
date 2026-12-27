import type { Preferences } from '../src/preferences'

const points = { academics: 40, tuition: 10, living: 10, language: 35, country: 5 }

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
  if (student.field !== programme.field || student.schoolGpa === null || !Object.keys(student.subjectGrades).length) return null
  const warnings: Warning[] = []
  const strengths: string[] = []
  const euros = (n: number) => n.toLocaleString('uk-UA', { maximumFractionDigits: 2 }) + ' €'
  const unknown = (criterion: Criterion, detail: string) =>
    warnings.push({ criterion, kind: 'unknown', message: 'Потрібно уточнити. ' + detail })
  const unmet = (criterion: Criterion, message: string) =>
    warnings.push({ criterion, kind: 'unmet', message })

  const { minGpa, scale, minNmt, requiresNmt, exam } = programme
  const needsNmt = requiresNmt || exam === 'nmt_required' || minNmt !== null
  if (minGpa !== null) {
    if (scale !== 'ua_12' || minGpa < 1 || minGpa > 12) unknown('academics', 'Шкала оцінок несумісна.')
    else if (student.schoolGpa < minGpa) unmet('academics', `Мінімальний бал ${minGpa}, у тебе ${student.schoolGpa}.`)
  } else if (!needsNmt || exam === 'school_grades_only') {
    unknown('academics', `Твій середній бал — ${student.schoolGpa} з 12. Поріг за цією шкалою не опубліковано в каталозі.`)
  }
  if (needsNmt) {
    if (minNmt === null || minNmt < 100 || minNmt > 200 || requiresNmt === false) {
      unknown('academics', 'Не визначено однозначних вимог до НМТ.')
    } else if (student.nmtScore === null) unknown('academics', 'Немає твого результату НМТ.')
    else if (student.nmtScore < minNmt) unmet('academics', `Потрібно ${minNmt} балів НМТ, у тебе ${student.nmtScore}.`)
  }
  if (exam && !['none', 'school_grades_only', 'nmt_required'].includes(exam)) {
    unknown('academics', exam === 'sat_act_accepted' ? 'Звір результат SAT або ACT з умовами нижче.'
      : exam === 'math_english' ? 'Перевір вимоги до тестів із математики й англійської.'
      : 'Перевір перелік вступних випробувань і строки подання документів.')
  } else if (!exam && requiresNmt === null && minNmt === null) {
    unknown('academics', 'Умови вступних випробувань не підтверджено.')
  }
  const grades = Object.values(student.subjectGrades)
  const average = grades.reduce((sum, value) => sum + value, 0) / grades.length
  const gradeScore = (25 * average + 15 * student.schoolGpa) / 12
  const academics = warnings.some(w => w.kind === 'unmet') ? 0 : Math.round(gradeScore)
  if (!warnings.length) strengths.push('Твої оцінки відповідають зазначеним академічним порогам.')

  function budget(key: 'tuition' | 'living', cost: number | null, limit: number) {
    const label = key === 'tuition' ? 'Навчання за рік' : 'Проживання за місяць'
    if (cost === null || !Number.isFinite(cost) || cost < 0) unknown(key, `${label} — ліміт ${euros(limit)}. Підтвердженої суми в євро немає.`)
    else if (cost > limit) unmet(key, `${label} — ${euros(cost)}. До цієї суми бракує ${euros(cost - limit)}.`)
    else {
      strengths.push(`${label} — ${euros(cost)} із ${euros(limit)}. ${cost === limit ? 'Рівно в межах бюджету.' : 'Запас — ' + euros(limit - cost) + '.'}`)
      return points[key]
    }
    return 0
  }

  const tuition = budget('tuition', programme.tuitionEur, student.maxTuitionEur)
  const living = budget('living', programme.monthlyLivingEur, student.monthlyLivingBudgetEur)
  const cefr = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
  const required = cefr.indexOf(programme.level ?? '')
  const skill = (student.languages ?? { [student.language]: student.level })[programme.language ?? '']
  const gap = required - cefr.indexOf(skill)
  let language = 0
  if (!programme.language) unknown('language', 'Мову навчання не підтверджено.')
  else if (!skill) unmet('language', 'Мови навчання немає серед твоїх відповідей.')
  else if (required < 0) {
    language = Math.round(points.language * (cefr.indexOf(skill) + 1) / cefr.length)
    unknown('language', `Твій рівень — ${skill}. Порогу CEFR у каталозі немає, враховано твій рівень за шкалою A1–C2.`)
  }
  else if (gap <= 0) {
    language = points.language
    strengths.push(`Твій рівень ${skill} відповідає вимозі ${programme.level} або перевищує її.`)
  }
  else {
    language = gap === 1 ? Math.round(points.language / 2) : 0
    unmet('language', `Потрібен рівень ${programme.level}, у тебе ${skill}.`)
  }

  const targets = student.targetCountries ?? (student.country ? [student.country] : [])
  const country = !targets.length || targets.includes(programme.country) ? points.country : 0
  if (!country) unmet('country', 'Програма в іншій країні.')
  else if (targets.length) strengths.push('Заклад в одній з обраних країн.')
  const breakdown = { academics, tuition, living, language, country }
  const uncertain = new Set(warnings.filter(w => w.kind === 'unknown' && w.criterion !== 'academics' && !(w.criterion === 'language' && language)).map(w => w.criterion))
  for (const w of warnings) if (w.kind === 'unmet') uncertain.delete(w.criterion)
  const unassessed = [...uncertain].reduce((sum, key) => sum + points[key], 0)
  const earned = academics + tuition + living + language + country
  const score = Math.round(100 * earned / (100 - unassessed))
  return { score, breakdown, warnings, strengths, unassessed }
}
