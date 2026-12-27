import type { Preferences } from './preferences'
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
  const free = student.maxTuitionEur === 0
  const median = free ? school.scores?.budget : school.scores?.contract
  if (student.nmtScore == null || !median || median <= 100) return
  const ratio = student.nmtScore <= median
    ? 0.8 * (student.nmtScore - 100) / (median - 100)
    : 0.8 + 0.2 * (student.nmtScore - median) / (200 - median)
  add('НМТ · ' + student.nmtScore + ' / медіана ' + median.toLocaleString('uk-UA'), 90, ratio)
  if (free) {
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
