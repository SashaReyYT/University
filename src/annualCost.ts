type Fee = {
  tuitionPerYear?: number | null
  currency: string | null
  feeConditions?: string | null
  freeIfStudiedInLocalLanguage?: boolean | null
}

export const costFormula = 'Річні витрати включають плату за навчання та 12 місяців проживання. Гуртожиток окремо не додається.'

export function annualCost(rule?: Fee | null, monthly?: number | null): number | null {
  const tuition = rule?.tuitionPerYear
  if (rule?.currency !== 'EUR' || tuition == null || monthly == null) return null
  if (![tuition, monthly].every(value => Number.isFinite(value) && value >= 0)) return null
  if (tuition === 0 && (rule.feeConditions || rule.freeIfStudiedInLocalLanguage)) return null
  return (Math.round(tuition * 100) + 12 * Math.round(monthly * 100)) / 100
}
