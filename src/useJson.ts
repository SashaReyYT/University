import { useEffect, useState } from 'react'

export function useJson<T>(url: string) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setError(false)
    setData(undefined)
    fetch(url, { signal })
      .then(response => {
        if (!response.ok) throw new Error()
        return response.json()
      })
      .then(value => { if (!signal.aborted) setData(value) })
      .catch(() => { if (!signal.aborted) setError(true) })
    return () => controller.abort()
  }, [url, attempt])

  return { data, error, retry: () => setAttempt(n => n + 1) }
}
