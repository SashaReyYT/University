import type { ProgrammePage } from '../server/programmes'

type Programme = ProgrammePage['items'][number]

export function ProgrammeCard({ programme }: { programme: Programme }) {
  const { title, university, language, durationMonths, fee } = programme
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
      </div>
      <ul>
        <li>{language ?? 'Мову не вказано'}</li>
        <li>{fee ? `${fee.amount.toLocaleString('uk-UA')} ${fee.currency} / рік (набір ${fee.year})` : 'Вартість потрібно уточнити'}</li>
        <li>{durationMonths ? `${durationMonths} міс.` : 'Тривалість невідома'}</li>
      </ul>
    </article>
  )
}
