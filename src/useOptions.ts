import type { FilterOptions } from '../server/programmes'
import { useJson } from './useJson'

export function useOptions(scope: 'questionnaire' | 'bachelor' | '' = '') {
  const { data: options, error, retry } = useJson<FilterOptions>('/api/catalog-options' + (scope ? '?' + scope : ''))
  return { options, error, retry }
}
