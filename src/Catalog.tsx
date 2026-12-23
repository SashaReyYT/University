import { useEffect, useState } from 'react'
import type { ProgrammePage } from '../server/programmes'
import { ProgrammeCard } from './ProgrammeCard'
import './catalog.css'

export function Catalog() {
  const [result, setResult] = useState<ProgrammePage>()
  const [page, setPage] = useState(1)
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<'loading' | 'error' | 'ready'>('loading')

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      setState('loading')
      try {
        const response = await fetch('/api/programmes?page=' + page, { signal })
        if (!response.ok) throw new Error()
        const data: ProgrammePage = await response.json()
        if (signal.aborted) return
        setResult(previous => {
          if (page === 1 || !previous) return data
          const seen = new Set(previous.items.map(item => item.id))
          return { ...data, items: [...previous.items, ...data.items.filter(item => !seen.has(item.id))] }
        })
        setState('ready')
      } catch {
        if (!signal.aborted) setState('error')
      }
    }
    load()
    return () => controller.abort()
  }, [page, attempt])

  return (
    <main className="container catalog">
      <h1>Каталог програм</h1>
      <p role="status">
        {state === 'loading' ? 'Завантажуємо програми…' :
          result && `Показано ${result.items.length} із ${result.total}`}
      </p>
      {result?.items.map(item => <ProgrammeCard key={item.id} programme={item} />)}
      {state === 'error' && (
        <div role="alert">
          <p>Не вдалося завантажити програми.</p>
          <button className="button" onClick={() => setAttempt(attempt + 1)}>Спробувати ще раз</button>
        </div>
      )}
      {state === 'ready' && result?.total === 0 && <p>У каталозі ще немає опублікованих програм.</p>}
      {state === 'ready' && result?.hasMore && (
        <button className="button" onClick={() => setPage(page + 1)}>Показати ще</button>
      )}
    </main>
  )
}
