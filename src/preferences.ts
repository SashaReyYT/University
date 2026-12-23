export const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
export const stages = { grade_10: '10 клас', grade_11: '11 клас', school_graduate: 'Випускник' }

export type Preferences = {
  educationStage: keyof typeof stages
  schoolGpa: number
  nmtScore: number | null
  field: string
  country: string | null
  language: string
  level: typeof levels[number]
  maxTuitionEur: number
  monthlyLivingBudgetEur: number
}

export const draftKey = 'questionnaire-v1'
