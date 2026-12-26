import { Link, useSearchParams } from 'react-router'
import type { Preferences } from './preferences'
import { SaveProfile } from './Profile'
import schools from './ukraine.json'
import sumy from './sumy.json'
import fields2026 from './fieldScores.json'

type Scores = { min: number, budget: number, contract: number | null }
const points = (value: number | null) => value?.toLocaleString('uk-UA') ?? 'немає даних'

function Admission({ scores }: { scores?: Scores }) {
  if (!scores) return <p>Бюджет і контракт · немає балів саме цього закладу за 2026 рік</p>
  return (
    <div className="admission">
      <p>Бюджет · мінімум серед зарахованих <strong>{points(scores.min)}</strong> · медіана {points(scores.budget)}</p>
      <p>Контракт · медіана зарахованих <strong>{points(scores.contract)}</strong></p>
      <a href="https://studinfo.org/analityka/prokhidni-baly-zminy" target="_blank" rel="noreferrer">Статистика зарахування 2026 ↗</a>
    </div>
  )
}

function Subjects({ fields }: { fields: string[] }) {
  const data: Record<string, (string | number)[]> = fields2026
  return <details>
    <summary>Спеціальності 2025 року ({fields.length}) · бали по Україні</summary>
    <p>Медіани зарахованих у 2026 році по всій Україні. Дані окремого вишу можуть відрізнятися.</p>
    <table className="subjects">
      <thead><tr><th>Спеціальність</th><th>Бюджет</th><th>Контракт</th></tr></thead>
      <tbody>{fields.map(field => {
        const [code, budget, contract] = data[field] ?? []
        return <tr key={field}>
          <th>{code} {field}</th>
          <td>{budget?.toLocaleString('uk-UA') ?? '—'}</td>
          <td>{contract?.toLocaleString('uk-UA') ?? '—'}</td>
        </tr>
      })}</tbody>
    </table>
    <a href="https://studinfo.org/analityka/prokhidni-baly-zminy" target="_blank" rel="noreferrer">Медіани по Україні ↗</a>
  </details>
}

function SumyScores() {
  return <details>
    <summary>СумДУ · мінімуми за спеціальностями</summary>
    <p>Денний бакалаврат, бюджет на загальних умовах. Риска означає, що бала немає.</p>
    <table>
      <thead><tr><th>Код</th><th>Бюджет</th><th>Контракт</th></tr></thead>
      <tbody>{sumy.map(([code, budget, contract]) =>
        <tr key={code}><th>{code}</th><td>{budget}</td><td>{contract}</td></tr>)}</tbody>
    </table>
    <a href="https://vstup.sumdu.edu.ua/vstup-u-tsyfrakh/" target="_blank" rel="noreferrer">Зведення СумДУ від 16.12.2026 ↗</a>
  </details>
}

const regions = [...new Set(schools.map(s => s.region))].sort((a, b) => a.localeCompare(b, 'uk'))
const normalize = (s: string) => s.toLowerCase().replace(/['’ʼ`«»"]/g, '')
const index = schools.map(s => ({ ...s, text: normalize([s.name, s.short, s.city, s.site, ...s.fields, s.price].join(' ')) }))
  .sort((a, b) => Number(a.branch) - Number(b.branch) || Number(!!b.fields.length) - Number(!!a.fields.length)
    || a.name.localeCompare(b.name, 'uk'))

export default function Ukraine({ student, onEdit }: { student?: Preferences, onEdit?: () => void }) {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const region = params.get('region')
  const words = normalize(query.trim()).split(/\s+/)
  const limit = Math.max(12, Number(params.get('limit')) || 12)
  const results = index.filter(s => (!region || region === s.region) && (!params.has('fee') || s.price)
    && (!params.has('scores') || s.scores) && (!params.has('bachelor') || s.fields.length) && words.every(word => s.text.includes(word)))

  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    next.delete('limit')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  return (
    <main className="container catalog ukraine">
      <div className="catalog-heading">
        <h1>Виші України</h1>
        {student ? <button className="button" onClick={onEdit}>Змінити відповіді</button>
          : <Link className="button" to="/catalog">Каталог програм</Link>}
      </div>
      {student && <>
        <SaveProfile student={student} />
        <p>У каталозі ще немає підтверджених наборів в Україні на 2027 рік. Нижче — довідник без персонального підбору.</p>
      </>}
      <p>За даними <a href="https://registry.edbo.gov.ua/opendata/universities">ЄДЕБО</a> на 26.12.2026.
        Спеціальності наведено за <a href="https://registry.edbo.gov.ua/opendata/entrant">зарахуванням на бакалаврат після школи у 2025 році</a>.</p>
      <p>Ціни наведено для окремих програм денної форми. Умови вступу на 2027 рік уточнюй у приймальній комісії.</p>
      <details className="score-guide">
        <summary>Як читати бали на бюджет і контракт</summary>
        <p>Конкурсний бал враховує вагу предметів НМТ та інші коефіцієнти. Для деяких спеціальностей потрібен творчий конкурс.</p>
        <p>У картці зведено результати вступу після школи за 2026 рік, включно з медичною магістратурою.
          Мінімум — найнижчий бал зарахованого серед усіх програм закладу. Медіана — середина списку за балами.
          Обидва показники залежать від конкурсу та пільг і не гарантують вступу.</p>
        <p>За <a href="https://mon.gov.ua/news/vstupna-kampaniia-2026-vidpovidaiemo-na-naiposhyrenishi-zapytannia-vstupnykiv">правилами МОН 2026 року</a> загальний поріг для більшості спеціальностей становив 130 на бюджет і від 100 на контракт. Для окремих спеціальностей і закладів вимоги вищі.</p>
      </details>
      <div className="catalog-tools">
        <input className="field" type="search" value={query} maxLength={200} onChange={e => update('q', e.target.value)}
          aria-label="Пошук вишів" placeholder="Назва, місто чи спеціальність" />
        <select className="field" aria-label="Регіон" value={region ?? ''} onChange={e => update('region', e.target.value)}>
          <option value="">Усі регіони</option>
          {regions.map(r => <option key={r} value={r}>{r === 'Київ' ? 'м. Київ' : r + ' область'}</option>)}
        </select>
      </div>
      <div className="directory-tools">
        <label><input type="checkbox" checked={params.has('bachelor')} onChange={e => update('bachelor', e.target.checked ? '1' : '')} /> З набором на бакалаврат у 2025</label>
        <label><input type="checkbox" checked={params.has('fee')} onChange={e => update('fee', e.target.checked ? '1' : '')} /> З ціною</label>
        <label><input type="checkbox" checked={params.has('scores')} onChange={e => update('scores', e.target.checked ? '1' : '')} /> З балами закладу</label>
        {params.size > 0 && <button className="reset" onClick={() => setParams({})}>Скинути</button>}
      </div>
      <p role="status">{results.length ? 'Знайдено закладів та підрозділів — ' + results.length : 'Нічого не знайдено. Зміни пошук або фільтри.'}</p>
      {results.slice(0, limit).map(s => (
        <article key={s.id} className="programme">
          <h2>{s.name}</h2>
          <p>{s.short && s.short !== s.name && s.short.length < 36 && s.short + ' · '}{s.city} · {s.owner} форма власності{s.branch && ' · Підрозділ'}</p>
          <Admission scores={s.scores} />
          {s.id === 168 && <SumyScores />}
          {s.price && <p className="deadline"><a href={s.source} target="_blank" rel="noreferrer">{s.price} ↗</a></p>}
          {!!s.fields.length && <Subjects fields={s.fields} />}
          <div className="directory-tools">
            {s.admission && <a href={s.admission} target="_blank" rel="noreferrer">Вступникам ↗</a>}
            {s.site && <a href={'https://' + s.site} target="_blank" rel="noreferrer">Сайт закладу ↗</a>}
            <a href={'https://registry.edbo.gov.ua/university/' + s.id} target="_blank" rel="noreferrer">ЄДЕБО ↗</a>
          </div>
        </article>
      ))}
      {limit < results.length && <button className="button" onClick={() => update('limit', String(limit + 12))}>Показати ще</button>}
    </main>
  )
}
