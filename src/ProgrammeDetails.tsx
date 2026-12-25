import { useEffect, useRef, useState } from 'react'
import { Bookmark } from './Favourites'
import { annualCost, costFormula } from './annualCost'
import type { ProgrammeInfo } from '../server/programmes'

const date = new Intl.DateTimeFormat('uk-UA', { dateStyle: 'medium', timeZone: 'UTC' })
const missing = 'Немає даних'
export const exams: Record<string, string> = {
  math_english: 'Математика й англійська мова',
  academic_selection: 'Конкурс документів та мотиваційного листа',
  reference_interview: 'Академічна рекомендація та співбесіда',
  none: 'Без іспитів', scio_osp_mat: 'SCIO OSP / MAT', nmt_required: 'НМТ',
  internal_written_exam: 'Внутрішній письмовий іспит', interview_portfolio: 'Співбесіда або портфоліо',
  school_grades_only: 'За шкільними оцінками', sat_act_accepted: 'SAT або ACT',
}
const modes: Record<string, string> = {
  'Full-time': 'Денна', 'Part-time': 'Неповний час', Hybrid: 'Змішана',
}

function Sources({ items, label }: { items: ProgrammeInfo['sources'], label: string }) {
  return items.map(({ url, date: checked }, index) => (
    <p key={index}>
      <a href={url} target="_blank" rel="noopener noreferrer">{label}</a>
      {' · Перевірено '}{date.format(new Date(checked))}
    </p>
  ))
}

function Conditions({ rule, living }: { rule: ProgrammeInfo['requirements'][number], living?: number }) {
  const total = annualCost(rule, living)
  const fee = rule.tuitionPerYear
  const exam = rule.admissionsExamType
  return (
    <section>
      <h3>Набір {rule.academicYear} · {rule.applicantCategory === 'ua' ? 'Вступники з України' : rule.applicantCategory}</h3>
      <dl>
        <dt>Мовні вимоги</dt>
        <dd>{[rule.language, rule.minLanguageLevel].filter(Boolean).join(' ') || missing}</dd>
        <dt>Вступні випробування</dt>
        <dd>{exam && Object.hasOwn(exams, exam) ? exams[exam] : exam ?? missing}</dd>
        {rule.minGpaRequired != null && <>
          <dt>Мінімальний середній бал</dt>
          <dd>{rule.minGpaRequired} {rule.gradingScale === 'ua_12' ? 'з 12' : rule.gradingScale}</dd>
        </>}
        {(rule.requiresNMT != null || rule.minNmtScore != null) && <>
          <dt>НМТ</dt>
          <dd>{rule.minNmtScore ?? (rule.requiresNMT ? 'Обов’язковий' : 'Не потрібен')}</dd>
        </>}
        {(rule.acceptsSat != null || rule.minSatScore != null) && <>
          <dt>SAT</dt>
          <dd>{rule.minSatScore ?? (rule.acceptsSat ? 'Приймають' : 'Не приймають')}</dd>
        </>}
        <dt>Плата за рік</dt>
        <dd>{fee != null && rule.currency ? fee.toLocaleString('uk-UA') + ' ' + rule.currency : missing}</dd>
        <dt>Кінцевий термін подання</dt>
        <dd>{rule.applicationDeadline ? date.format(new Date(rule.applicationDeadline)) : missing}</dd>
        <dt>Витрати за рік</dt>
        <dd>{total == null ? missing : total.toLocaleString('uk-UA') + ' €'}</dd>
      </dl>
      {rule.freeIfStudiedInLocalLanguage && <p>Навчання місцевою мовою безкоштовне.</p>}
      {rule.feeConditions && <p>{rule.feeConditions}</p>}
      {rule.notes && <p>{rule.notes}</p>}
      <Sources items={rule.sources} label="Умови вступу" />
    </section>
  )
}

function Information({ info }: { info: ProgrammeInfo }) {
  const { university, studyMode } = info
  return (
    <>
      <p>{university.name}</p>
      <Sources items={info.sources} label="Офіційне джерело програми" />
      <dl>
        <dt>Мова навчання</dt><dd>{info.language ?? missing}</dd>
        <dt>Форма навчання</dt>
        <dd>{studyMode && Object.hasOwn(modes, studyMode) ? modes[studyMode] : studyMode ?? missing}</dd>
        <dt>Гуртожиток</dt>
        <dd>
          {university.dormitory == null ? missing : university.dormitory ? 'Є' : 'Немає'}
          {university.dormitory && university.monthlyCost != null && ` · ${university.monthlyCost} € / місяць`}
        </dd>
      </dl>
      <Sources items={university.sources} label="Джерело університету" />
      <p>Проживання за місяць — {university.living == null ? missing : university.living.toLocaleString('uk-UA') + ' €'}.</p>
      <p>{costFormula}</p>
      {!info.requirements.length && <p>Немає даних про актуальні умови вступу.</p>}
      {info.requirements.map(rule => (
        <Conditions key={rule.academicYear + ':' + rule.applicantCategory} rule={rule} living={university.living} />
      ))}
    </>
  )
}

type Fit = NonNullable<ReturnType<typeof import('../server/matching').matchProgramme>>

function Explanation({ fit }: { fit: Fit }) {
  const labels = { academics: 'Освіта й іспити', tuition: 'Навчання', living: 'Проживання', language: 'Мова', country: 'Країна' }
  const groups = {
    required: 'Невиконані вимоги',
    unknown: 'Потрібно уточнити',
    preference: 'Розбіжності з побажаннями',
  }
  return (
    <section className="explanation">
      <h3>Відповідність критеріям · {fit.score}%</h3>
      <dl>{Object.entries(labels).map(([key, label]) => (
        <div key={key}><dt>{label}</dt><dd>{fit.breakdown[key as keyof typeof labels]}</dd></div>
      ))}</dl>
      {Object.entries(groups).map(([key, label]) => {
        const warnings = fit.warnings.filter(w => {
          if (w.kind === 'unknown') return key === 'unknown'
          return key === (['academics', 'language'].includes(w.criterion) ? 'required' : 'preference')
        })
        return warnings.length > 0 && <div key={key} className={key}>
          <strong>{label}</strong>
          {warnings.map(w => <p key={w.message}>{w.message.replace(/^Потрібно уточнити\. /, '')}</p>)}
        </div>
      })}
    </section>
  )
}

type Props = { id: string, title: string, fit?: Fit, onClose: () => void }

export function ProgrammeDetails({ id, title, fit, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [info, setInfo] = useState<ProgrammeInfo>()
  const [error, setError] = useState(false)

  useEffect(() => {
    dialog.current?.showModal()
    const controller = new AbortController()
    fetch('/api/programmes/' + encodeURIComponent(id), { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error()
        return response.json()
      })
      .then(setInfo)
      .catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [id])

  return (
    <dialog className="details" ref={dialog} aria-label={title} onClose={onClose}>
      <div className="details-head">
        <h2>{title}</h2>
        <Bookmark id={id} />
        <button aria-label="Закрити" onClick={() => dialog.current?.close()}>×</button>
      </div>
      {fit && <Explanation fit={fit} />}
      {error ? <p role="alert">Не вдалося завантажити інформацію про програму.</p>
        : info ? <Information info={info} /> : <p role="status">Завантажуємо деталі…</p>}
    </dialog>
  )
}
