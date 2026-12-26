import { useState } from 'react'
import { useJson } from './useJson'
import { Link, useNavigate, useSearchParams } from 'react-router'
import counts from './countries.json'

type School = { id: string, name: string, alt: string, city: string, site: string }
const regions = new Intl.DisplayNames('uk', { type: 'region' })
const countries = Object.entries(counts).map(([code, count]) => ({
  code, count, name: code === 'XK' ? 'Косово' : regions.of(code) ?? code,
})).sort((a, b) => a.name.localeCompare(b.name, 'uk'))
const normalize = (s: string) => s.toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/\p{M}/gu, '')

export default function Europe() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const selected = params.get('country') ?? ''
  const code = Object.hasOwn(counts, selected) ? selected : 'PL'

  function choose(value: string) {
    if (value === 'UA') navigate('/catalog/ukraine')
    else setParams({ country: value })
  }
  return (
    <main className="container catalog ukraine">
      <div className="catalog-heading">
        <h1>Виші Європи</h1>
        <div className="directory-tools">
          <Link to="/catalog/ukraine">Виші України</Link>
          <Link to="/catalog">Каталог програм</Link>
        </div>
      </div>
      <p>Довідник закладів та підрозділів на 26.12.2026. Перевір умови вступу на сайті закладу.</p>
      <label>Країна
        <select className="field" value={code} onChange={e => choose(e.target.value)}>
          {countries.map(c => <option key={c.code} value={c.code}>{c.name} ({c.count})</option>)}
          <option value="UA">Україна</option>
        </select>
      </label>
      <Directory key={code} code={code} query={params.get('q') ?? ''} />
    </main>
  )
}

function Directory({ code, query }: { code: string, query: string }) {
  const { data: schools, error, retry } = useJson<School[]>('/europe/' + code + '.json')
  const [input, setInput] = useState(query)
  const [limit, setLimit] = useState(12)

  if (error) return <button className="button" onClick={retry}>Спробувати ще раз</button>
  if (!schools) return <p role="status">Завантажуємо…</p>
  const words = normalize(input.trim()).split(/\s+/)
  const results = schools.filter(s => {
    const text = normalize([s.name, s.alt, s.city, s.site].join(' '))
    return words.every(word => text.includes(word))
  })
  const polish = code === 'PL'
  const registry = polish ? 'https://radon.nauka.gov.pl/dane/profil/' : 'https://data.deqar.eu/institution/'
  return <>
    <input className="field school-search" type="search" placeholder="Назва або місто" aria-label="Назва або місто"
      value={input} onChange={e => { setInput(e.target.value); setLimit(12) }} />
    <p role="status">Знайдено {results.length} із {schools.length} · {polish
      ? <a href="https://radon.nauka.gov.pl/">RAD-on</a>
      : <a href="https://www.eqar.eu/qa-results/download-data-sets/">DEQAR</a>}</p>
    {results.slice(0, limit).map(s => (
      <article key={s.id} className="programme">
        <h2>{s.name}</h2>
        {s.alt && <p>{s.alt}</p>}
        {s.city && <p>{s.city}</p>}
        <div className="directory-tools">
          {s.site && <a href={s.site} target="_blank" rel="noreferrer">Сайт закладу ↗</a>}
          {s.id !== 'ium' && <a href={registry + s.id} target="_blank" rel="noreferrer">{polish ? 'RAD-on' : 'DEQAR'} ↗</a>}
        </div>
      </article>
    ))}
    {limit < results.length && <button className="button" onClick={() => setLimit(limit + 12)}>Показати ще</button>}
  </>
}
