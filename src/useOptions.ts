import { useEffect, useState } from 'react'
import type { FilterOptions } from '../server/programmes'

export function useOptions(questionnaire = false) {
  const [options, setOptions] = useState<FilterOptions>()
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setError(false)
    fetch('/api/catalog-options' + (questionnaire ? '?questionnaire' : ''), { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error()
        return response.json()
      })
      .then(setOptions)
      .catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [attempt, questionnaire])

  return { options, error, retry: () => setAttempt(value => value + 1) }
}
