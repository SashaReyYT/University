import { lazy, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { ProgrammePage } from '../server/programmes'
import type { Preferences } from './preferences'
import { ProgrammeCard } from './ProgrammeCard'
import { SaveProfile } from './Profile'
import { CatalogFilters } from './CatalogFilters'
import { useOptions } from './useOptions'
import './catalog.css'

const Ukraine = lazy(() => import('./Ukraine'))

type CatalogProps = { student?: Preferences, onEdit?: () => void }

export function Catalog({ student, onEdit }: CatalogProps) {
  const [view, setView] = useSearchParams()
  const choices = useOptions(student ? 'bachelor' : '')
  const [input, setInput] = useState('')
  const [filters, setFilters] = useState(new URLSearchParams())
  const [sort, setSort] = useState(student ? 'match' : 'name')
  const query = input.trim().replace(/\s+/g, ' ')
  const params = new URLSearchParams(filters)
  const fee = params.get('maxFee')
  if (fee) params.set('maxFee', String(Number(fee)))
  if (query) params.set('q', query)
  function reset() {
    setInput('')
    setFilters(new URLSearchParams())
  }
  const onReset = params.size ? reset : undefined
  params.set('sort', sort)
  const search = params.toString()
  if (view.has('ua')) return <Ukraine onBack={() => setView({})} />
  return (
    <main className="container catalog">
      <div className="catalog-heading">
        <h1>{student ? 'Результати підбору' : 'Каталог програм'}</h1>
        {student && <button className="button" onClick={onEdit}>Змінити відповіді</button>}
      </div>
      {student && <SaveProfile student={student} />}
      {(!student || student.targetCountries?.includes('UA')) &&
        <button className="button ua-toggle" onClick={() => setView({ ua: '1' })}>Україна · програми 2025</button>}
      <div className="catalog-grid">
        <CatalogFilters {...choices} filters={filters} onChange={setFilters} fixedField={student?.field} />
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
                list="universities" autoComplete="off"
                aria-label="Програма, університет або місто"
                placeholder="Програма, університет або місто"
                maxLength={200}
                value={input}
                onChange={event => setInput(event.target.value)}
              />
              <datalist id="universities">
                {choices.options?.universities.map(name => <option key={name} value={name} />)}
              </datalist>
            </label>
            <select className="field" aria-label="Сортування" value={sort} onChange={event => setSort(event.target.value)}>
              {student && <option value="match">За відповідністю</option>}
              <option value="name">Назва від А до Я</option>
              <option value="name-desc">Назва від Я до А</option>
              <option value="tuition">Плата в € за зростанням</option>
              <option value="tuition-desc">Плата в € за спаданням</option>
            </select>
          </div>
          <Results key={search} params={search} onReset={onReset} student={student} />
        </section>
      </div>
    </main>
  )
}

function Results({ params, onReset, student }: { params: string, onReset?: () => void, student?: Preferences }) {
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
        const endpoint = student ? '/api/recommendations' : '/api/programmes'
        const response = await fetch(endpoint + '?page=' + page + '&' + params, student ? {
          signal, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(student),
        } : { signal })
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
    const searching = new URLSearchParams(params).has('q')
    const timer = setTimeout(load, searching && page === 1 && !attempt ? 220 : 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [page, attempt, params, student])

  return (
    <>
      <p role="status">
        {state === 'loading' ? 'Завантажуємо програми…' :
          result && `Показано ${result.items.length} із ${result.total}`}
      </p>
      {result?.related && <p>За цими умовами немає точних збігів за спеціальністю. Нижче — інші програми обраного напряму.</p>}
      {result?.items.map(item => <ProgrammeCard key={item.id} programme={item} />)}
      {state === 'error' && (
        <div role="alert">
          <p>Не вдалося завантажити програми.</p>
          <button className="button" onClick={() => setAttempt(attempt + 1)}>Спробувати ще раз</button>
        </div>
      )}
      {state === 'ready' && result?.total === 0 && (
        onReset ? <>
          <p>Нічого не знайдено.</p>
          <button className="button" onClick={onReset}>Скинути пошук і фільтри</button>
        </> : <p>{student ? 'За цим напрямом ще немає перевірених програм бакалаврату. Зміни напрям в анкеті.'
          : 'У каталозі ще немає опублікованих програм.'}</p>
      )}
      {state === 'ready' && result?.hasMore && (
        <button className="button" onClick={() => setPage(page + 1)}>Показати ще</button>
      )}
    </>
  )
}
