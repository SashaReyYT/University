import { Link, useSearchParams } from 'react-router'
import type { Preferences } from './preferences'
import { SaveProfile } from './Profile'
import { codes, groups, specialties, specialtyId, uaCode } from './uaFields'
import stats from './uaStats.json'
import data from './uaPrograms.json'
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

function SumyScores() {
  return <details>
    <summary>СумДУ · мінімуми за спеціальностями</summary>
    <p>Денний бакалаврат, бюджет на загальних умовах. Риска означає, що бала немає.</p>
    <table className="subjects">
      <thead><tr><th>Спеціальність</th><th>Бюджет</th><th>Контракт</th></tr></thead>
      <tbody>{sumy.map(([code, budget, contract]) =>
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
const programs = data.programs as unknown as Record<number, [string, string, string, string[]][]>
const index = all.map(s => ({
  ...s, text: normalize([s.name, s.short, s.city, s.site, s.price].join(' ')),
  courses: (programs[s.id] ?? []).map(([degree, code, title, entry]) => ({
    degree, code, title, entry, text: normalize([title, code, specialties[code].name, degrees[degree]].join(' ')),
  })),
})).sort((a, b) => Number(!!a.archived) - Number(!!b.archived) || Number(a.branch) - Number(b.branch)
  || Number(!!b.courses.length) - Number(!!a.courses.length) || a.name.localeCompare(b.name, 'uk'))

export default function Ukraine({ student, onEdit, onBack }: { student?: Preferences, onEdit?: () => void, onBack?: () => void }) {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const region = params.get('region')
  const choice = params.has('all') ? '' : uaCode(student?.subInterests)
  const reset: Record<string, string> = student ? { all: '1' } : onBack ? { ua: '1' } : {}
  const group = params.get('group') ?? specialties[choice]?.group ?? choice
  const code = specialtyId(params.get('specialty') ?? (specialties[choice] ? choice : ''))
  const degree = params.get('degree') ?? (params.has('bachelor') ? '1' : '')
  const basis = params.get('basis') ?? (choice || params.has('bachelor') ? '40' : '')
  const words = normalize(query.trim()).split(/\s+/).filter(Boolean)
  const limit = Math.max(12, Number(params.get('limit')) || 12)
  const results = index.flatMap(s => {
    if ((s.archived && !params.has('archive')) || (region && region !== s.region)
      || (params.has('fee') && !s.price) || (params.has('scores') && !s.scores)) return []
    const terms = words.filter(word => !s.text.includes(word))
    const matches = s.courses.filter(p => (!degree || degree === p.degree) && (!basis || p.entry.includes(basis))
      && (!group || specialties[p.code].group === group) && (!code || code === specialtyId(p.code))
      && terms.every(term => p.text.includes(term)))
    if (!matches.length && (terms.length || degree || basis || group || code)) return []
    return [{ ...s, matches }]
  })
  const filtered = [...params.keys()].some(key => !['all', 'ua'].includes(key)) || choice
  const total = results.reduce((sum, s) => sum + s.matches.length, 0)

  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    next.delete('limit')
    if (choice) {
      next.set('all', '1')
      if (group) next.set('group', group)
      if (code) next.set('specialty', code)
      if (basis) next.set('basis', basis)
    }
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
      {student && <>
        <SaveProfile student={student} />
        <p>У каталозі ще немає підтверджених наборів в Україні на 2027 рік. Нижче — дані за 2025 рік. Оцінки й бюджет не впливають на цей перелік.</p>
      </>}
      <p>За даними <a href="https://registry.edbo.gov.ua/opendata/universities">ЄДЕБО</a> на 27.12.2026.
        Програми наведено за <a href="https://registry.edbo.gov.ua/opendata/entrant">зарахуванням у 2025 році</a>. Для об’єднаних пропозицій окремі назви можуть бути відсутні.</p>
      <p>Назви програм є для {stats.withPrograms} із {stats.schools} закладів і підрозділів.
        В архіві ще {stats.archive} закладів та {stats.archivedPrograms} програм.</p>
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
          aria-label="Пошук вишів" placeholder="Виш, місто або програма" />
        <select className="field" aria-label="Регіон" value={region ?? ''} onChange={e => update('region', e.target.value)}>
          <option value="">Усі регіони</option>
          {regions.map(r => <option key={r} value={r}>{r === 'Київ' ? 'м. Київ' : r + ' область'}</option>)}
        </select>
      </div>
      <div className="ua-filters">
        <select className="field" aria-label="Галузь знань" value={group} onChange={e => update('group', e.target.value)}>
          <option value="">Усі галузі</option>
          {Object.entries(groups).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <select className="field" aria-label="Спеціальність" value={code} onChange={e => update('specialty', e.target.value)}>
          <option value="">Усі спеціальності</option>
          {codes.filter(id => !group || specialties[id].group === group).map(id =>
            <option key={id} value={id}>{specialties[id].name}</option>)}
        </select>
        <select className="field" aria-label="Ступінь" value={degree} onChange={e => update('degree', e.target.value)}>
          <option value="">Усі ступені</option>
          {Object.entries(degrees).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <select className="field" aria-label="Основа вступу" value={basis} onChange={e => update('basis', e.target.value)}>
          <option value="">Усі основи вступу</option>
          {Object.entries(bases).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </div>
      <div className="directory-tools">
        <label><input type="checkbox" checked={params.has('archive')} onChange={e => update('archive', e.target.checked ? '1' : '')} /> Включити архівні заклади</label>
        <label><input type="checkbox" checked={params.has('fee')} onChange={e => update('fee', e.target.checked ? '1' : '')} /> З ціною</label>
        <label><input type="checkbox" checked={params.has('scores')} onChange={e => update('scores', e.target.checked ? '1' : '')} /> З балами закладу</label>
        {filtered && <button className="reset" onClick={() => setParams(reset)}>Скинути</button>}
      </div>
      <p role="status">{results.length ? 'Знайдено закладів та підрозділів — ' + results.length + ' · програм — ' + total : 'Нічого не знайдено. Зміни пошук або фільтри.'}</p>
      {results.slice(0, limit).map(s => (
        <article key={s.id} className="programme">
          <h2>{s.name}</h2>
          <p>{s.short && s.short !== s.name && s.short.length < 36 && s.short + ' · '}{s.city} · {s.owner} форма власності{s.branch && ' · Підрозділ'}</p>
          {s.archived && <p>Архів · запис закладу заблоковано в ЄДЕБО.</p>}
          {s.matches.length ? <details open={!!(query || code || group || degree || basis)}>
            <summary>Освітні програми 2025 ({s.matches.length})</summary>
            <ul className="ua-programs">{s.matches.map(p => <li key={[p.degree, p.code, p.title].join('-')}>
              <strong>{p.title}</strong>
              <div>{degrees[p.degree]} · {specialties[p.code].name}</div>
              <div>Основа вступу — {p.entry.map(id => bases[id]).join(', ')}</div>
            </li>)}</ul>
          </details> : <p>У відкритих даних за 2025 рік немає назв програм цього закладу.</p>}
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
