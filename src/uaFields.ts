import data from './uaSpecialties.json' with { type: 'json' }

export const groups: Record<string, string> = {
  A: 'Освіта',
  B: 'Культура, мистецтво та гуманітарні науки',
  C: 'Соціальні науки, журналістика, інформація та міжнародні відносини',
  D: 'Бізнес, адміністрування та право',
  E: 'Природничі науки, математика та статистика',
  F: 'Інформаційні технології',
  G: 'Інженерія, виробництво та будівництво',
  H: 'Сільське, лісове, рибне господарство та ветеринарна медицина',
  I: 'Охорона здоров’я та соціальне забезпечення',
  J: 'Транспорт та послуги',
  K: 'Безпека та оборона',
}

export const specialties: Record<string, { name: string, group: string, count: number }> = data
export const codes = Object.keys(data).sort((a, b) => a.localeCompare(b, 'uk', { numeric: true }))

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
  return value?.startsWith('ua.') ? value.slice(3) : ''
}
