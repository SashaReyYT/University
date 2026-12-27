import type { Preferences } from './preferences'
import { specialties, specialtyId, uaCode } from './uaFields.ts'

type Course = { code: string, title: string, degree: string, entry: string[], funded: boolean }
type School = { scores?: { budget: number, contract: number | null }, price?: string, archived?: boolean }
const eur = 48.0318

export function universityFit(student: Preferences, school: School, courses: Course[]) {
  const choice = uaCode(student.subInterests)
  const eligible = courses.filter(p => p.entry.includes('40'))
  if (!choice || school.archived || !eligible.length) return
  const group = specialties[choice]?.group ?? choice
  const related = eligible.filter(p => specialties[p.code].group === group)
  const exact = related.filter(p => !specialties[choice] || specialtyId(p.code) === choice)
  const parts: { label: string, weight: number, percent: number }[] = []
  function add(label: string, weight: number, ratio: number) {
    parts.push({ label, weight, percent: Math.round(100 * Math.min(1, Math.max(0, ratio))) })
  }
  add('Обраний напрям', 25, exact.length ? 1 : related.length ? 0.5 : 0)
  add('Вибір програм · до п’яти', 10, exact.length / 5)
  add('Частка програм галузі у виші', 10, related.length / eligible.length)
  add('Середній бал', 10, student.schoolGpa / 12)
  const grades = Object.values(student.subjectGrades)
  if (grades.length) add('Профільні предмети', 15, grades.reduce((a, b) => a + b, 0) / grades.length / 12)

  const median = student.maxTuitionEur === 0 ? school.scores?.budget : school.scores?.contract
  if (student.nmtScore && median) add('НМТ до медіани вишу', 15, student.nmtScore / median)
  if (student.maxTuitionEur === 0 && exact.length) {
    add('Зарахування на бюджет у 2025', 15, exact.some(p => p.funded) ? 1 : 0)
  } else if (school.price) {
    const [title, fee] = school.price.split(' · ')
    const amount = fee?.match(/^([\d ]+) грн(?:\/рік| за перший рік)$/)
    if (amount && exact.some(p => p.degree === '1' && p.title === title)) {
      add('Бюджет на навчання', 15, student.maxTuitionEur * eur / Number(amount[1].replaceAll(' ', '')))
    }
  }
  const weight = parts.reduce((sum, p) => sum + p.weight, 0)
  const score = Math.round(parts.reduce((sum, p) => sum + p.weight * p.percent, 0) / weight)
  return { score: Math.max(1, score), parts, weight }
}
