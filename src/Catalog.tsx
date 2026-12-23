import { useEffect, useState } from 'react'
import type { ProgrammePage } from '../server/programmes'
import { ProgrammeCard } from './ProgrammeCard'
import { CatalogFilters } from './CatalogFilters'
import './catalog.css'

export function Catalog() {
  const [input, setInput] = useState('')
  const [filters, setFilters] = useState(new URLSearchParams())
  const [sort, setSort] = useState('name')
  const query = input.trim().replace(/\s+/g, ' ')
  const params = new URLSearchParams(filters)
  const fee = params.get('maxFee')
  if (fee) params.set('maxFee', String(Number(fee)))
  if (query) params.set('q', query)
  const filtered = params.size > 0
  params.set('sort', sort)
  return (
    <main className="container catalog">
      <h1>Каталог програм</h1>
      <div className="catalog-grid">
        <CatalogFilters filters={filters} onChange={setFilters} />
        <section aria-label="Програми">
          <div className="catalog-tools">
            <label className="search">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <circle cx="10" cy="10" r="7" />
                <path d="m15 15 6 6" />
              </svg>
              <input
                className="field"
                type="search"
                aria-label="Програма, університет або місто"
                placeholder="Програма, університет або місто"
                maxLength={200}
                value={input}
                onChange={event => setInput(event.target.value)}
              />
            </label>
            <select className="field" aria-label="Сортування" value={sort} onChange={event => setSort(event.target.value)}>
              <option value="name">Назва від А до Я</option>
              <option value="name-desc">Назва від Я до А</option>
              <option value="tuition">Плата в € за зростанням</option>
              <option value="tuition-desc">Плата в € за спаданням</option>
            </select>
          </div>
          <Results key={params.toString()} params={params.toString()} filtered={filtered} />
        </section>
      </div>
    </main>
  )
}

function Results({ params, filtered }: { params: string, filtered: boolean }) {
  const query = new URLSearchParams(params).get('q')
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
        const response = await fetch('/api/programmes?page=' + page + '&' + params, { signal })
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
    const timer = setTimeout(load, query && page === 1 && !attempt ? 220 : 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [page, attempt, params, query])

  return (
    <>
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
      {state === 'ready' && result?.total === 0 && (
        <p>{filtered ? 'Нічого не знайдено. Зміни пошук або фільтри.'
          : 'У каталозі ще немає опублікованих програм.'}</p>
      )}
      {state === 'ready' && result?.hasMore && (
        <button className="button" onClick={() => setPage(page + 1)}>Показати ще</button>
      )}
    </>
  )
}
