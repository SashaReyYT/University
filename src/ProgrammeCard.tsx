import type { ProgrammePage } from '../server/programmes'
import { useState } from 'react'
import { ProgrammeDetails } from './ProgrammeDetails'
import { Bookmark } from './Favourites'
import { CompareChoice } from './Comparison'

type Programme = ProgrammePage['items'][number]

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
          <div className="fit"><strong>{programme.score}%</strong> відповідність</div>
        )}
      </div>
      {!!programme.fit?.unassessed && (
        <p>Бракує даних для оцінки ще {programme.fit.unassessed} зі 100 балів. Причини — у деталях.</p>
      )}
      <ul>
        <li>{language ?? 'Мову не вказано'}</li>
        <li>{fee ? `${fee.amount.toLocaleString('uk-UA')} ${fee.currency} / рік (набір ${fee.year})` : 'Вартість потрібно уточнити'}</li>
        <li>{durationMonths ? `${durationMonths} міс.` : 'Тривалість невідома'}</li>
      </ul>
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
