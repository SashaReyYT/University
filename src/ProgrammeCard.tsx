import type { ProgrammePage } from '../server/programmes'
import { useEffect, useState } from 'react'
import { ProgrammeDetails } from './ProgrammeDetails'
import { Bookmark } from './Favourites'
import { CompareChoice } from './Comparison'

type Programme = ProgrammePage['items'][number]

const plural = new Intl.PluralRules('uk')
const day = 86400000

function Deadline({ date }: { date: string }) {
  const [today, setToday] = useState(() => Math.floor(Date.now() / day))
  useEffect(() => {
    const timer = setTimeout(() => setToday(Math.floor(Date.now() / day)), (today + 1) * day - Date.now())
    return () => clearTimeout(timer)
  }, [today])
  const days = Date.parse(date) / day - today
  const unit = plural.select(days)
  const left = days < 0 ? 'Строк минув' : days === 0 ? 'Сьогодні, перевір час' :
    days + ' ' + (unit === 'one' ? 'день' : unit === 'few' ? 'дні' : 'днів')
  return <p className="deadline">Подання заяв до <time dateTime={date}>{date.split('-').reverse().join('.')}</time> · {left}</p>
}

export function ProgrammeCard({ programme }: { programme: Programme }) {
  const { title, university, language, durationMonths, fee } = programme
  const [open, setOpen] = useState(false)
  return (
    <article className="programme">
      <div className="programme-heading">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2 9 12 3l10 6H2ZM5 11v7m5-7v7m4-7v7m5-7v7M2 21h20" />
        </svg>
        <div>
          <h2>{title}</h2>
          <p>{[university.name, university.city].filter(Boolean).join(' · ')}</p>
        </div>
        {programme.score != null && (
          <div className="fit"><strong>{programme.score}%</strong> збіг</div>
        )}
      </div>
      {programme.fit?.warnings.some(w => w.kind === 'unmet' && ['language', 'academics'].includes(w.criterion)) &&
        <p>Є невиконані вимоги до вступу. Переглянь деталі.</p>}
      {!!programme.fit?.unassessed && (
        <p>Збіг розраховано з {100 - programme.fit.unassessed} доступних балів.</p>
      )}
      <ul>
        <li>{language ?? 'Мову не вказано'}</li>
        <li>{fee ? `${fee.amount.toLocaleString('uk-UA')} ${fee.currency} / рік (набір ${fee.year})` : 'Вартість потрібно уточнити'}</li>
        <li>{durationMonths ? `${durationMonths} міс.` : 'Тривалість невідома'}</li>
      </ul>
      {programme.deadline && <Deadline date={programme.deadline} />}
      <div className="card-actions">
        <CompareChoice id={programme.id} />
        <Bookmark id={programme.id} />
        <button className="details-link" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          Детальніше
        </button>
      </div>
      {open && <ProgrammeDetails id={programme.id} title={title} fit={programme.fit} onClose={() => setOpen(false)} />}
    </article>
  )
}
