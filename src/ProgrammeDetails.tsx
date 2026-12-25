import { useEffect, useRef, useState } from 'react'
import { Bookmark } from './Favourites'
import { annualCost, costFormula } from './annualCost'
import type { ProgrammeInfo } from '../server/programmes'

const date = new Intl.DateTimeFormat('uk-UA', { dateStyle: 'medium', timeZone: 'UTC' })
const missing = 'Немає даних'
export const degrees: Record<string, string> = { bachelor: 'Бакалаврат', master: 'Магістратура', prep_course: 'Підготовчий курс' }
type Rule = ProgrammeInfo['requirements'][number]

export function languageRequirement(rule: Rule) {
  if (rule.minLanguageLevel) return [rule.language, rule.minLanguageLevel].filter(Boolean).join(' ')
  const example = rule.notes?.match(/IELTS Academic (?:від )?\d\.\d(?:, [^().]*?\d\.\d)?/)?.[0]
  if (example) return 'Один із варіантів — ' + example
  if (rule.notes?.includes('окремий мовний тест не вимагається')) return 'Потрібна англійська. Окремий мовний тест не вимагається.'
  return 'Уточни рівень у приймальній комісії'
}
export const exams: Record<string, string> = {
  interview: 'Співбесіда', portfolio_and_interview: 'Портфоліо та співбесіда',
  creative_interview: 'Творчі завдання та співбесіда', english_oral: 'Тест з англійської та усний іспит',
  math_written_oral: 'Письмовий та усний іспит з математики', math_physics: 'Математика й фізика',
  math_chem: 'Математика й хімія', bio_chem: 'Біологія й хімія',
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

function Conditions({ rule, living }: { rule: Rule, living?: number }) {
  const total = annualCost(rule, living)
  const fee = rule.tuitionPerYear
  const exam = rule.admissionsExamType
  return (
    <section>
      <h3>Набір {rule.academicYear} · {rule.applicantCategory === 'ua' ? 'Вступники з України' : rule.applicantCategory}</h3>
      <dl>
        <dt>Мовні вимоги</dt>
        <dd>{languageRequirement(rule)}</dd>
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
        <dt>Подання заяв</dt>
        <dd>{rule.applicationOpens && date.format(new Date(rule.applicationOpens)) + ' – '}
          {rule.applicationDeadline ? date.format(new Date(rule.applicationDeadline)) : missing}</dd>
        <dt>Витрати за рік</dt>
        <dd>{total == null ? missing : total.toLocaleString('uk-UA') + ' €'}</dd>
      </dl>
      {rule.freeIfStudiedInLocalLanguage && <p>Навчання місцевою мовою безкоштовне.</p>}
      {rule.feeConditions && <p>{rule.feeConditions}</p>}
      {rule.notes && <>
        <h4>Що підготувати</h4>
        <ul>{rule.notes.split(/(?<=\.)\s+(?=[А-ЯІЇЄA-Z])/).map((line, i) => <li key={i}>{line}</li>)}</ul>
      </>}
      <Sources items={rule.sources} label="Умови вступу" />
    </section>
  )
}

function Information({ info }: { info: ProgrammeInfo }) {
  const { university, studyMode } = info
  return (
    <>
      <p><strong>{university.name}</strong> · {university.city}, {university.country}</p>
      {info.degree === 'master' && <p>Для вступу потрібна попередня вища освіта.</p>}
      <Sources items={info.sources} label="Офіційне джерело програми" />
      <dl>
        <dt>Програма</dt><dd>{info.degree && degrees[info.degree]}{info.months && ` · ${info.months} міс.`}</dd>
        <dt>Напрям</dt><dd>{info.field ?? missing}</dd>
        <dt>Мова навчання</dt><dd>{info.language ?? missing}</dd>
        <dt>Форма навчання</dt>
        <dd>{studyMode && Object.hasOwn(modes, studyMode) ? modes[studyMode] : studyMode ?? missing}</dd>
        <dt>Гуртожиток</dt>
        <dd>
          {university.dormitory == null ? missing : university.dormitory ? 'Є' : 'Немає'}
          {university.dormitory && university.monthlyCost != null && ` · ${university.monthlyCost} € / місяць`}
        </dd>
      </dl>
      {university.website && /^https?:\/\//.test(university.website) &&
        <p><a href={university.website} target="_blank" rel="noopener noreferrer">Сайт університету</a></p>}
      {university.living == null ? <p>Уточни ціну житла в університеті. Без неї річні витрати не розраховано.</p>
        : <p>Проживання — {university.living.toLocaleString('uk-UA')} € на місяць. {costFormula}</p>}
      {!info.requirements.length && <p>Немає даних про актуальні умови вступу.</p>}
      {info.requirements.map(rule => (
        <Conditions key={rule.academicYear + ':' + rule.applicantCategory} rule={rule} living={university.living} />
      ))}
    </>
  )
}

type Fit = NonNullable<ReturnType<typeof import('../server/matching').matchProgramme>>

function Explanation({ fit, rule }: { fit: Fit, rule?: Rule }) {
  const labels = { academics: 'Освіта й іспити', tuition: 'Навчання', living: 'Проживання', language: 'Мова', country: 'Країна' }
  const groups = {
    required: 'Невиконані вимоги',
    unknown: 'Потрібно уточнити',
    preference: 'Розбіжності з побажаннями',
  }
  return (
    <section className="explanation">
      <h3>Збіг за анкетою · {fit.score} зі 100 балів</h3>
      {fit.unassessed > 0 && <p>Ще {fit.unassessed} балів не вдалося оцінити. Це не прогноз вступу.</p>}
      {!!fit.strengths.length && <div className="positive">
        <strong>Що тобі підходить</strong>
        {fit.strengths.map(text => <p key={text}>{text}</p>)}
      </div>}
      {Object.entries(groups).map(([key, label]) => {
        const warnings = fit.warnings.filter(w => {
          if (w.kind === 'unknown') return key === 'unknown'
          return key === (['academics', 'language'].includes(w.criterion) ? 'required' : 'preference')
        })
        return warnings.length > 0 && <div key={key} className={key}>
          <strong>{label}</strong>
          {warnings.map(w => <p key={w.message}>
            {w.message.replace(/^Потрібно уточнити\. /, '')}
            {w.criterion === 'language' && rule && !rule.minLanguageLevel && <><br />{languageRequirement(rule)}</>}
          </p>)}
        </div>
      })}
      <details>
        <summary>Як нараховано бали</summary>
        <dl>{Object.entries(labels).map(([key, label]) => (
          <div key={key}><dt>{label}</dt><dd>{fit.breakdown[key as keyof typeof labels]}</dd></div>
        ))}</dl>
      </details>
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
      {fit && <Explanation fit={fit} rule={info?.requirements.length === 1 ? info.requirements[0] : undefined} />}
      {error ? <p role="alert">Не вдалося завантажити інформацію про програму.</p>
        : info ? <Information info={info} /> : <p role="status">Завантажуємо деталі…</p>}
    </dialog>
  )
}
