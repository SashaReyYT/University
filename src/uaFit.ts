import type { Preferences } from './preferences'
import { levels } from './preferences.ts'
import { specialties, specialtyId, titleKey, uaCode, uaTitle } from './uaFields.ts'

type Course = { code: string, title: string, degree: string, entry: string[], funded: boolean }
type School = { scores?: { budget: number, contract: number | null }, price?: string, archived?: boolean }
const eur = 48.0318

export function universityFit(student: Preferences, school: School, courses: Course[]) {
  const choice = uaCode(student.subInterests)
  const title = titleKey(uaTitle(student.subInterests))
  if (!choice || school.archived) return
  const exact = courses.filter(p => p.entry.includes('40') && (!title || titleKey(p.title) === title)
    && (specialties[choice] ? specialtyId(p.code) === choice : specialties[p.code].group === choice))
  if (!exact.length) return
  const parts: { label: string, weight: number, percent: number }[] = []
  function add(label: string, weight: number, ratio: number) {
    parts.push({ label, weight, percent: Math.round(100 * Math.min(1, Math.max(0, ratio))) })
  }
  const grades = Object.values(student.subjectGrades)
  if (grades.length) add('Профільні предмети', 35, grades.reduce((a, b) => a + b, 0) / grades.length / 12)
  add('Середній бал', 15, student.schoolGpa / 12)
  const languages = student.languages ?? { [student.language]: student.level }
  const english = exact.every(p => /англійською мовою навчання|\(англомовна\)/i.test(p.title))
  const skills = english ? [languages.en] : Object.values(languages)
  const best = Math.max(0, ...skills.map(level => levels.indexOf(level) + 1))
  add(english ? 'Англійська мова' : 'Іноземна мова', 30, best / levels.length)

  const median = student.maxTuitionEur === 0 ? school.scores?.budget : school.scores?.contract
  if (student.nmtScore && median) add('НМТ до медіани вишу', 10, student.nmtScore / median)
  if (student.maxTuitionEur === 0) {
    add('Зарахування на бюджет у 2025', 10, exact.some(p => p.funded) ? 1 : 0)
  } else if (school.price) {
    const [title, fee] = school.price.split(' · ')
    const amount = fee?.match(/^([\d ]+) грн(?:\/рік| за перший рік)$/)
    if (amount && exact.some(p => p.degree === '1' && titleKey(p.title) === titleKey(title))) {
      add('Бюджет на навчання', 10, student.maxTuitionEur * eur / Number(amount[1].replaceAll(' ', '')))
    }
  }
  const weight = parts.reduce((sum, p) => sum + p.weight, 0)
  const score = Math.round(parts.reduce((sum, p) => sum + p.weight * p.percent, 0) / weight)
  return { score: Math.max(1, score), parts, weight }
}
