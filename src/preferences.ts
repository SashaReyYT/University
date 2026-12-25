export const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
export const stages = { grade_9: '9 клас', grade_10: '10 клас', grade_11: '11 клас', school_graduate: 'Випускник', university_student: 'Студент університету' }
export const degrees = { bachelor: 'Бакалаврат', prep_course: 'Підготовчий курс', master: 'Магістратура' }
export const sat = { not_taken: 'Не складаю', planning_to_take: 'Планую складати', has_score: 'Маю результат' }
export const scales = {
  ua_12: ['1–12', 1, 12], ua_nmt_200: ['НМТ 100–200', 100, 200], kz_5: ['1–5', 1, 5],
  kz_unt_140: ['UNT 0–140', 0, 140], pl_6: ['1–6', 1, 6], pl_matura_100: ['Matura 0–100%', 0, 100],
  de_1_6: ['1–4 (1 — найкраще)', 1, 4], scale_100: ['0–100%', 0, 100], scale_4_gpa: ['GPA 0–4', 0, 4],
} as const

export type Preferences = {
  educationStage: keyof typeof stages
  degreeLevel?: keyof typeof degrees
  targetCountries?: string[]
  languages?: Record<string, typeof levels[number]>
  subInterests?: string[]
  gradingScale?: keyof typeof scales
  subjectGrades?: Record<string, number>
  satStatus?: keyof typeof sat
  satScore?: number | null
  schoolGpa: number
  nmtScore: number | null
  field: string
  country: string | null
  language: string
  level: typeof levels[number]
  maxTuitionEur: number
  monthlyLivingBudgetEur: number
}

export const draftKey = 'questionnaire-v2'
