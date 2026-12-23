import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { ProgrammeInfo } from '../server/programmes'
import { useComparison, limit } from './Comparison'
import { ProgrammeDetails, exams } from './ProgrammeDetails'
import { Bookmark } from './Favourites'
import { annualCost, costFormula } from './annualCost'
import './compare.css'

const degrees: Record<string, string> = { bachelor: 'Бакалавр', master: 'Магістр', prep_course: 'Підготовчий курс' }
const money = (value: number, currency: string) =>
  value.toLocaleString('uk-UA') + ' ' + (currency === 'EUR' ? '€' : currency)

function criteria(info: ProgrammeInfo | null) {
  const [first, second] = info?.requirements ?? []
  const rule = first && first.academicYear !== second?.academicYear ? first : null
  const exam = rule?.admissionsExamType
  const degree = info?.degree
  const location = info?.university
  return {
    'Місто': location?.city && [location.city, location.country].join(', '),
    'Ступінь': degree && (Object.hasOwn(degrees, degree) ? degrees[degree] : degree),
    'Мова навчання': info?.language,
    'Мовний рівень': rule?.minLanguageLevel,
    'Тривалість': info?.months && info.months + ' міс.',
    'Набір': rule?.academicYear,
    'Середній бал': rule?.minGpaRequired != null
      ? rule.minGpaRequired + (rule.gradingScale === 'ua_12' ? ' / 12' : ' ' + (rule.gradingScale ?? '')) : null,
    'Випробування': exam && (Object.hasOwn(exams, exam) ? exams[exam] : exam),
    'НМТ': rule?.minNmtScore ?? (rule?.requiresNMT == null ? null : rule.requiresNMT ? 'Обов’язковий' : 'Не потрібен'),
    'Навчання за рік': rule?.tuitionPerYear != null && rule.currency
      ? money(rule.tuitionPerYear, rule.currency) + (rule.feeConditions || rule.freeIfStudiedInLocalLanguage ? ' (за умовами)' : '') : null,
    'Проживання за місяць': location?.living != null ? money(location.living, 'EUR') : null,
    'Витрати за рік': annualCost(rule, location?.living),
  }
}

async function load(id: string, signal: AbortSignal): Promise<ProgrammeInfo | null> {
  const response = await fetch('/api/programmes/' + encodeURIComponent(id), { signal })
  if (response.status === 404) return null
  if (!response.ok) throw new Error()
  return response.json()
}

// The API supplies duration in months and costs per year or month for each row.
function normalized(value: string | number | null | undefined) {
  if (value == null) return null
  if (typeof value === 'number') return value
  return value.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('uk-UA')
}

export function CompareView() {
  const { ids, toggle } = useComparison()
  const [records, setRecords] = useState<Record<string, ProgrammeInfo | null>>({})
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState(false)
  const [open, setOpen] = useState<string>()
  const [differences, setDifferences] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setError(false)
    Promise.all(ids.map(async id => [id, await load(id, controller.signal)] as const))
      .then(rows => { if (!controller.signal.aborted) setRecords(Object.fromEntries(rows)) })
      .catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [ids, attempt])

  const ready = ids.every(id => Object.hasOwn(records, id))
  const columns = ids.map(id => ({ id, info: records[id], values: criteria(records[id]) }))
  const rows = Object.keys(criteria(null)) as (keyof ReturnType<typeof criteria>)[]
  const visible = differences ? rows.filter(label =>
    new Set(columns.map(column => normalized(column.values[label]))).size > 1
  ) : rows
  const costs = columns.map(column => column.values['Витрати за рік']).filter(value => value !== null)
  const minimum = costs.length ? Math.min(...costs) : null
  return (
    <main className="container compare">
      <div className="catalog-heading">
        <div>
          <h1>Порівняння програм</h1>
          <p>Обрано {ids.length} з {limit}</p>
        </div>
        <Link className="button" to="/catalog">{ids.length < limit ? 'Додати програму' : 'До каталогу'}</Link>
      </div>
      {error ? <button className="button" onClick={() => setAttempt(attempt + 1)}>Завантажити ще раз</button>
        : !ready ? <p role="status">Завантажуємо програми…</p>
        : ids.length < 2 ? <>
          <p>Для порівняння вибери щонайменше дві програми в каталозі.</p>
          {ids.length === 1 && <button className="button" onClick={() => toggle(ids[0])}>
            Вилучити · {records[ids[0]]?.title ?? 'Програма недоступна'}
          </button>}
        </> : (
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Порівняння вибраних програм">
            <table aria-label="Порівняння програм">
              <thead><tr>
                <th scope="col">Критерій</th>
                {columns.map(({ id, info }) => (
                  <th scope="col" key={id}>
                    <button className="remove-column" aria-label={'Вилучити ' + (info?.title ?? 'програму')}
                      onClick={() => toggle(id)}>×</button>
                    <svg className="compare-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                      <path d="M2 9 12 3l10 6H2ZM5 11v7m5-7v7m4-7v7m5-7v7M2 21h20" />
                    </svg>
                    <strong>{info?.title ?? 'Програма недоступна'}</strong>
                    <span>{info?.university.name}</span>
                  </th>
                ))}
              </tr></thead>
              <tbody>
                {!visible.length && <tr>
                  <td colSpan={columns.length + 1}>За наявними даними відмінностей немає. Вимкни «Лише відмінності», щоб переглянути всі критерії.</td>
                </tr>}
                {visible.map(label => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {columns.map(({ id, values }) => {
                      const value = values[label]
                      if (label !== 'Витрати за рік' || typeof value !== 'number') {
                        return <td key={id}>{value ?? 'Немає даних'}</td>
                      }
                      return <td key={id} className={value === minimum ? 'minimum' : undefined}>
                        <strong>{money(value, 'EUR')}</strong>
                        {value === minimum && <small>Найменша відома сума</small>}
                      </td>
                    })}
                  </tr>
                ))}
              </tbody>
              <tfoot><tr>
                <th scope="row">Дії</th>
                {columns.map(({ id, info }) => (
                  <td key={id}>{info && <div className="compare-actions">
                    <button onClick={() => setOpen(id)}>Детальніше</button>
                    <Bookmark id={id} />
                  </div>}</td>
                ))}
              </tr></tfoot>
            </table>
          </div>
        )}
      {ready && !error && ids.length >= 2 && (
        <div className="comparison-options">
          <p>{costFormula}</p>
          <label>
            <input type="checkbox" checked={differences} onChange={event => setDifferences(event.target.checked)} />
            Лише відмінності
          </label>
        </div>
      )}
      {open && records[open] && <ProgrammeDetails id={open} title={records[open].title} onClose={() => setOpen(undefined)} />}
    </main>
  )
}
