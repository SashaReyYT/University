import data from './uaSpecialties.json' with { type: 'json' }

export const groups: Record<string, string> = {
  H: 'Аграрні науки та ветеринарія',
  K: 'Безпека та оборона',
  D: 'Бізнес, управління та право',
  G: 'Інженерія, архітектура та будівництво',
  F: 'Інформаційні технології',
  B: 'Культура, мистецтво та гуманітарні науки',
  I: 'Медицина та соціальна робота',
  A: 'Освіта та спорт',
  E: 'Природничі науки та математика',
  C: 'Суспільні науки та міжнародні відносини',
  J: 'Транспорт, туризм і послуги',
}

export const examples: Record<string, string> = {
  H: 'Агрономія, лісове господарство, ветеринарна медицина',
  K: 'Правоохоронна діяльність, пожежна та цивільна безпека',
  D: 'Маркетинг, фінанси, менеджмент, право',
  G: 'Архітектура, машинобудування, харчові технології',
  F: 'Розробка програм, кібербезпека, комп’ютерні науки',
  B: 'Дизайн, музика, філологія, історія',
  I: 'Медицина, стоматологія, реабілітація, соціальна робота',
  A: 'Дошкільна освіта, викладання у школі, спорт',
  E: 'Біологія, хімія, фізика, математика, статистика',
  C: 'Психологія, економіка, журналістика, міжнародні відносини',
  J: 'Туризм, готельна справа, авіація, автомобільний транспорт',
}

export const specialties: Record<string, { name: string, group: string, count: number }> = data
const byName = new Map(Object.keys(data).sort().map(id => [specialties[id].name, id]))
export const codes = [...byName.values()].sort((a, b) => specialties[a].name.localeCompare(specialties[b].name, 'uk'))

export function specialtyId(id: string) {
  return byName.get(specialties[id]?.name) ?? id
}

export const programCounts: Record<string, number> = {}
for (const [id, item] of Object.entries(specialties)) {
  const key = specialtyId(id)
  programCounts[key] = (programCounts[key] ?? 0) + item.count
}

const subjects: Record<string, string> = {
  A: 'humanities_social', B: 'humanities_social', C: 'humanities_social', D: 'business_economics',
  E: 'natural_sciences', F: 'computer_science', G: 'engineering_tech', H: 'natural_sciences',
  I: 'medicine_healthcare', J: 'engineering_tech', K: 'law_governance',
  C1: 'business_economics', D8: 'law_governance', D9: 'law_governance', G17: 'architecture',
  H7: 'engineering_tech', I10: 'humanities_social', I11: 'humanities_social',
  J2: 'business_economics', J3: 'business_economics',
}

export function uaChoice(code: string) {
  if (!code) return { field: '', subInterests: [], subjectGrades: {} }
  const group = specialties[code]?.group ?? code
  const field = /^(B[1-6]|022)$/.test(code) ? 'arts_design' : subjects[code] ?? subjects[group]
  return { field, subInterests: ['ua.' + code], subjectGrades: {} }
}

export function uaCode(interests?: string[]) {
  const value = interests?.[0]
  return value?.startsWith('ua.') ? specialtyId(value.slice(3)) : ''
}

export function uaTitle(interests?: string[]) {
  return interests?.find(value => value.startsWith('uaTitle:'))?.slice(8) ?? ''
}

export function titleKey(title: string) {
  return title.toLowerCase().replace(/['’ʼ`]/g, '').trim()
}
