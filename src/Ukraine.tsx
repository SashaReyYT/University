import { Fragment, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { Preferences } from './preferences'
import { SaveProfile } from './Profile'
import { codes, groups, specialties, specialtyId, titleKey, uaCode, uaTitle } from './uaFields'
import { universityFit } from './uaFit'
import data from './uaPrograms.json'
import schools from './ukraine.json'
import sumy from './sumy.json'
import fields2026 from './fieldScores.json'

type Scores = { min: number, budget: number, contract: number | null }
const points = (value: number | null) => value?.toLocaleString('uk-UA') ?? 'немає даних'

function Admission({ scores }: { scores?: Scores }) {
  if (!scores) return null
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
    <summary>Спеціальності 2025 року · бали по Україні</summary>
    <p>Медіани зарахованих у 2026 році по всій Україні. Дані окремого вишу можуть відрізнятися.</p>
    <table className="subjects">
      <thead><tr><th>Спеціальність</th><th>Бюджет</th><th>Контракт</th></tr></thead>
      <tbody>{fields.map(field => {
        const [, budget, contract] = data[field] ?? []
        return <tr key={field}>
          <th>{field}</th>
          <td>{budget?.toLocaleString('uk-UA') ?? '—'}</td>
          <td>{contract?.toLocaleString('uk-UA') ?? '—'}</td>
        </tr>
      })}</tbody>
    </table>
    <a href="https://studinfo.org/analityka/prokhidni-baly-zminy" target="_blank" rel="noreferrer">Медіани по Україні ↗</a>
  </details>
}

const sumyNames: Record<string, string> = {
  'A4.021': 'Англійська мова та зарубіжна література',
  'B11.041': 'Германські мови та переклад (англійська)',
  'C1.01': 'Економіка',
  'G4.02': 'Теплоенергетика',
  'G11.01': 'Верстати та інструменти',
  'G11.03': 'Технологічні машини та обладнання',
  'I5.01': 'Медсестринство',
  'I7.01': 'Фізична терапія',
}

function SumyScores({ selected }: { selected: Set<string> }) {
  const rows = sumy.filter(([id]) => selected.has(id.split('.')[0]))
  if (!rows.length) return null
  return <details>
    <summary>СумДУ · мінімуми за спеціальностями</summary>
    <p>Денний бакалаврат, бюджет на загальних умовах. Риска означає, що бала немає.</p>
    <table className="subjects">
      <thead><tr><th>Спеціальність</th><th>Бюджет</th><th>Контракт</th></tr></thead>
      <tbody>{rows.map(([code, budget, contract]) =>
        <tr key={code}><th>{sumyNames[code] ?? specialties[code].name}</th><td>{budget}</td><td>{contract}</td></tr>)}</tbody>
    </table>
    <a href="https://vstup.sumdu.edu.ua/vstup-u-tsyfrakh/" target="_blank" rel="noreferrer">Зведення СумДУ від 16.12.2026 ↗</a>
  </details>
}

const degrees: Record<string, string> = {
  1: 'Бакалавр', 2: 'Магістр', 7: 'Доктор філософії', 10: 'Доктор мистецтва', 9: 'Фаховий молодший бакалавр',
}
const bases: Record<string, string> = {
  30: '9 класів', 40: '11 класів', 510: 'Кваліфікований робітник', 520: 'Молодший спеціаліст',
  530: 'Фаховий молодший бакалавр', 610: 'Молодший бакалавр', 620: 'Бакалавр', 630: 'Спеціаліст',
  640: 'Магістр', 650: 'Доктор філософії',
}
type School = typeof schools[number] & { archived?: boolean }
const all: School[] = [...schools, ...data.archived]
const regions = [...new Set(all.map(s => s.region))].sort((a, b) => a.localeCompare(b, 'uk'))
const normalize = (s: string) => s.toLowerCase().replace(/['’ʼ`«»"]/g, '')
const programs = data.programs as unknown as Record<number, [string, string, string, string[], boolean][]>
const index = all.map(s => ({
  ...s, text: normalize([s.name, s.short, s.city, s.site, s.price].join(' ')),
  courses: (programs[s.id] ?? []).map(([degree, code, title, entry, funded]) => ({
    degree, code, title, entry, funded, text: normalize([title, code, specialties[code].name, degrees[degree]].join(' ')),
  })),
})).sort((a, b) => Number(!!a.archived) - Number(!!b.archived) || Number(a.branch) - Number(b.branch)
  || Number(!!b.courses.length) - Number(!!a.courses.length) || a.name.localeCompare(b.name, 'uk'))

type IndexedSchool = typeof index[number]
type Result = IndexedSchool & { showPrice: boolean, matches: IndexedSchool['courses'], fit: ReturnType<typeof universityFit> }

function SchoolDetails({ school: s }: { school: Result }) {
  const selected = new Set(s.matches.map(p => specialtyId(p.code)))
  const fields = s.fields.filter(name => s.matches.some(p => specialties[p.code].name === name))
  return <>
    {s.fit && <div className="ua-breakdown">
      <h2>Відповідність анкеті · {s.fit.score}%</h2>
      {s.fit.parts.map(part => <div key={part.label}>
        <span>{part.label}</span><b>{part.percent}%</b><small>{(part.percent * part.weight / 100).toLocaleString('uk-UA')} з {part.weight}</small>
      </div>)}
      <p>Максимум за доступними критеріями — {s.fit.weight} балів. Результат переведено у відсотки.</p>
      <p>Рейтинг показує збіг з анкетою. Він не прогнозує зарахування. Враховано лише доступні дані.</p>
    </div>}
    {s.archived && <p>Архів · запис закладу заблоковано в ЄДЕБО.</p>}
    {s.matches.length ? <details open>
      <summary>Освітні програми · 2025</summary>
      <ul className="ua-programs">{s.matches.map(p => <li key={[p.degree, p.code, p.title].join('-')}>
        <strong>{p.title}</strong>
        <div>{degrees[p.degree]} · {specialties[p.code].name}</div>
        <div>Основа вступу — {p.entry.map(id => bases[id]).join(', ')}</div>
      </li>)}</ul>
    </details> : <p>У відкритих даних за 2025 рік немає назв програм цього закладу.</p>}
    <Admission scores={s.scores} />
    {s.id === 168 && <SumyScores selected={selected} />}
    {s.showPrice && <p className="deadline"><a href={s.source} target="_blank" rel="noreferrer">{s.price} ↗</a></p>}
    {!!fields.length && <Subjects fields={fields} />}
    <div className="directory-tools">
      {s.admission && <a href={s.admission} target="_blank" rel="noreferrer">Вступникам ↗</a>}
      {s.site && <a href={'https://' + s.site} target="_blank" rel="noreferrer">Сайт закладу ↗</a>}
      <a href={'https://registry.edbo.gov.ua/university/' + s.id} target="_blank" rel="noreferrer">ЄДЕБО ↗</a>
    </div>
  </>
}

export default function Ukraine({ student, onEdit, onBack }: { student?: Preferences, onEdit?: () => void, onBack?: () => void }) {
  const [params, setParams] = useSearchParams()
  const [expanded, setExpanded] = useState<number>()
  const [filters, setFilters] = useState(false)
  const ranked = student?.nmtScore != null
  const [sort, setSort] = useState(ranked ? 'fit' : 'name')
  const query = params.get('q') ?? ''
  const region = params.get('region')
  const choice = uaCode(student?.subInterests)
  const title = uaTitle(student?.subInterests)
  const reset: Record<string, string> = onBack ? { ua: '1' } : {}
  const group = specialties[choice]?.group ?? (choice || params.get('group') || '')
  const code = specialties[choice] ? choice : specialtyId(params.get('specialty') ?? '')
  const degree = params.get('degree') ?? (params.has('bachelor') ? '1' : '')
  const basis = choice ? '40' : params.get('basis') ?? (params.has('bachelor') ? '40' : '')
  const words = normalize(query.trim()).split(/\s+/).filter(Boolean)
  const limit = Math.max(12, Number(params.get('limit')) || 12)
  const results: Result[] = index.flatMap(s => {
    if ((s.archived && !params.has('archive')) || (region && region !== s.region)
      || (params.has('scores') && !s.scores)) return []
    const terms = words.filter(word => !s.text.includes(word))
    const matches = s.courses.filter(p => (!degree || degree === p.degree) && (!basis || p.entry.includes(basis))
      && (!group || specialties[p.code].group === group) && (!code || code === specialtyId(p.code))
      && (!title || titleKey(p.title) === titleKey(title))
      && terms.every(term => p.text.includes(term)))
    if (!matches.length && (terms.length || degree || basis || group || code)) return []
    const pricedTitle = titleKey(s.price?.split(' · ')[0] ?? '')
    const showPrice = !!s.price && (!student || matches.some(p => p.degree === '1' && titleKey(p.title) === pricedTitle))
    if (params.has('fee') && !showPrice) return []
    const fit = student && universityFit(student, s, matches)
    return [{ ...s, matches, fit, showPrice }]
  })
  results.sort((a, b) => {
    if (a.archived !== b.archived) return a.archived ? 1 : -1
    if (sort === 'fit') return (b.fit?.score ?? 0) - (a.fit?.score ?? 0) || b.matches.length - a.matches.length
    if (sort === 'count') return b.matches.length - a.matches.length
    if (sort === 'budget') return (a.scores?.budget ?? Infinity) - (b.scores?.budget ?? Infinity)
    return Number(a.branch) - Number(b.branch) || a.name.localeCompare(b.name, 'uk')
  })
  const filtered = [...params.keys()].some(key => !['all', 'ua'].includes(key)) || choice
  const total = results.reduce((sum, s) => sum + s.matches.length, 0)

  function update(key: string, value: string) {
    if (key !== 'limit') setExpanded(undefined)
    const next = new URLSearchParams(params)
    next.delete('limit')
    if (key === 'group') next.delete('specialty')
    if (key === 'degree' || key === 'basis') next.delete('bachelor')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  return (
    <main className="container catalog ukraine">
      <div className="catalog-heading">
        <h1>Виші України</h1>
        {onBack ? <button className="button" onClick={onBack}>Відкриті набори</button>
          : student ? <button className="button" onClick={onEdit}>Змінити відповіді</button>
          : <Link className="button" to="/catalog">Каталог програм</Link>}
      </div>
      {student && <SaveProfile student={student} />}
      <div className="ua-toolbar">
        <label className="search">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
          </svg>
          <input className="field" type="search" value={query} maxLength={200} onChange={e => update('q', e.target.value)}
            aria-label="Пошук вишів" placeholder="Виш, місто або програма" />
        </label>
        <select className="field" aria-label="Регіон" value={region ?? ''} onChange={e => update('region', e.target.value)}>
          <option value="">Усі регіони</option>
          {regions.map(r => <option key={r} value={r}>{r === 'Київ' ? 'м. Київ' : r + ' область'}</option>)}
        </select>
        <button className="button" aria-expanded={filters} aria-controls="ua-filters" onClick={() => setFilters(!filters)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M3 7h4m5 0h9M3 17h10m5 0h3"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>
          </svg>Фільтри
        </button>
      </div>
      <section id="ua-filters" hidden={!filters}>
        <div className="ua-filters">
          <select className="field" aria-label="Галузь знань" disabled={!!choice} value={group} onChange={e => update('group', e.target.value)}>
            <option value="">Усі галузі</option>
            {Object.entries(groups).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
          <select className="field" aria-label="Спеціальність" disabled={!!specialties[choice]} value={code} onChange={e => update('specialty', e.target.value)}>
            <option value="">Усі спеціальності</option>
            {codes.filter(id => !group || specialties[id].group === group).map(id =>
              <option key={id} value={id}>{specialties[id].name}</option>)}
          </select>
          <select className="field" aria-label="Ступінь" value={degree} onChange={e => update('degree', e.target.value)}>
            <option value="">Усі ступені</option>
            {Object.entries(degrees).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
          <select className="field" aria-label="Основа вступу" disabled={!!choice} value={basis} onChange={e => update('basis', e.target.value)}>
            <option value="">Усі основи вступу</option>
            {Object.entries(bases).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </div>
        <div className="directory-tools">
          <label><input type="checkbox" checked={params.has('archive')} onChange={e => update('archive', e.target.checked ? '1' : '')} /> Включити архівні заклади</label>
          <label><input type="checkbox" checked={params.has('fee')} onChange={e => update('fee', e.target.checked ? '1' : '')} /> З ціною</label>
          <label><input type="checkbox" checked={params.has('scores')} onChange={e => update('scores', e.target.checked ? '1' : '')} /> З балами закладу</label>
        </div>
      </section>
      {filtered && <div className="ua-active">
        {[title || specialties[code]?.name || groups[group], degrees[degree], bases[basis], params.has('archive') && 'З архівом',
          params.has('fee') && 'З ціною', params.has('scores') && 'З балами'].filter(Boolean).map(label =>
          <span key={String(label)}>{label}</span>)}
        {params.size > Object.keys(reset).length && <button className="reset" onClick={() => { setParams(reset); setExpanded(undefined) }}>Скинути</button>}
      </div>}
      <div className="ua-summary">
        <span role="status">{results.length ? <>Закладів <b>{results.length}</b> · Програм <b>{total.toLocaleString('uk-UA')}</b></> : 'Нічого не знайдено. Зміни фільтри.'}</span>
        <select aria-label="Сортування" value={sort} onChange={e => setSort(e.target.value)}>
          {ranked && <option value="fit">За відповідністю</option>}
          <option value="name">За назвою</option>
          <option value="count">За кількістю програм</option>
          <option value="budget">Бюджетний бал за зростанням</option>
        </select>
      </div>
      <div className="ua-years">Програми за 2025 рік · Медіани балів за 2026 рік</div>
      {!!results.length && <div className="ua-wrap">
        <table className="ua-table" aria-label="Виші України">
          <thead><tr>
            <th>Заклад освіти</th><th>Програми <small>2025</small></th>
            <th>Бюджет <small>медіана 2026</small></th><th>Контракт <small>медіана 2026</small></th>
            {ranked && <th>Відповідність</th>}<th aria-label="Деталі" />
          </tr></thead>
          <tbody>{results.slice(0, limit).map(s => {
            const open = expanded === s.id
            const toggle = () => setExpanded(open ? undefined : s.id)
            return <Fragment key={s.id}>
              <tr className="ua-row" data-open={open} onClick={toggle}>
                <th scope="row"><button aria-expanded={open}>{s.name.replace(/^"(.+)"$/, '$1')}</button>
                  <small>{s.city} · {s.archived ? 'Архів' : s.owner}{s.branch && ' · Підрозділ'}</small>
                </th>
                <td data-label="Програми">{s.matches.length || '—'}</td>
                <td data-label="Бюджет">{s.scores?.budget?.toLocaleString('uk-UA') ?? '—'}</td>
                <td data-label="Контракт">{s.scores?.contract?.toLocaleString('uk-UA') ?? '—'}</td>
                {ranked && <td className="ua-match" aria-label="Відповідність">{s.fit ? <>
                  <strong>{s.fit.score}%</strong><span><i style={{ width: s.fit.score + '%' }} /></span>
                </> : '—'}</td>}
                <td className="ua-arrow" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.7" fill="none"><path d="m5 8 5 5 5-5"/></svg></td>
              </tr>
              {open && <tr><td className="ua-detail" colSpan={ranked ? 6 : 5}>
                <SchoolDetails school={s} />
              </td></tr>}
            </Fragment>
          })}</tbody>
        </table>
      </div>}
      {limit < results.length && <button className="button" onClick={() => update('limit', String(limit + 12))}>Показати ще</button>}
      {ranked && <details className="score-guide">
        <summary>Як рахуються відсотки</summary>
        <p>НМТ дає до 90 балів. Порівнюємо твій результат із медіаною конкурсних балів вишу за 2026 рік. Якщо бюджет на навчання нульовий, беремо медіану бюджету, інакше — контракту.</p>
        <p>На нашій шкалі 100 балів НМТ дають 0 із 90, медіана вишу — 72, а 200 балів — 90. Між цими точками оцінка зростає рівномірно. Без медіани ставимо риску.</p>
        <p>Це орієнтир для порівняння вишів. Офіційний конкурсний бал залежить від ваги предметів і може враховувати творчий конкурс.</p>
        <p>До 10 балів дає річний бюджет порівняно з відомою ціною програми за <a href="https://bank.gov.ua/ua/markets/exchangerates?date=27.12.2026" target="_blank" rel="noreferrer">курсом НБУ 27.12.2026</a>. Для нульового бюджету перевіряємо, чи були бюджетні зарахування після школи у 2025 році.</p>
      </details>}
    </main>
  )
}
