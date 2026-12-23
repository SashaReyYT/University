import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { draftKey, levels, stages, type Preferences } from './preferences'
import { useOptions } from './useOptions'
import { HelpFooter } from './Home'
import { Catalog } from './Catalog'
import './questionnaire.css'

const steps = ['Освіта', 'Напрям і країна', 'Мова навчання', 'Бюджет']
const fields = [
  ['educationStage', 'schoolGpa', 'nmtScore'],
  ['field', 'country'], ['language', 'level'], ['maxTuitionEur', 'monthlyLivingBudgetEur'],
] as const
type Key = keyof Preferences
type Draft = Partial<Record<Key, string>>

function restore(): { step: number, answers: Draft } {
  try {
    const saved = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null')
    if (saved?.answers && Number.isInteger(saved.step) && saved.step >= 0 && saved.step <= 4 &&
        Object.values(saved.answers).every(value => typeof value === 'string')) return saved
  } catch { /* Storage may be unavailable in private browsing. */ }
  return { step: 0, answers: {} }
}

export function Questionnaire() {
  const navigate = useNavigate()
  const location = useLocation()
  const editingProfile = location.state?.editProfile === true
  const { options, error, retry } = useOptions()
  const [{ step, answers }, setDraft] = useState(restore)
  const [errors, setErrors] = useState<Draft>({})
  const [student, setStudent] = useState<Preferences | null>(null)
  const [previous, setPrevious] = useState<{ answers: Draft, student: Preferences }>()
  const heading = useRef<HTMLHeadingElement>(null)
  const summary = step === 4

  useEffect(() => {
    if (previous || editingProfile) return
    try { sessionStorage.setItem(draftKey, JSON.stringify({ step, answers })) } catch { /* In-memory only. */ }
  }, [step, answers, previous, editingProfile])
  useEffect(() => { heading.current?.focus() }, [step])

  function update(key: Key, value: string) {
    setDraft({ step, answers: { ...answers, [key]: value } })
    setErrors({ ...errors, [key]: undefined })
  }

  function move(next: number) {
    setErrors({})
    setDraft({ step: next, answers })
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (summary) {
      if (editingProfile) navigate('/questionnaire', { replace: true })
      setPrevious(undefined)
      const number = (value?: string) => Number(value?.replace(',', '.'))
      setStudent({
        educationStage: answers.educationStage as Preferences['educationStage'],
        schoolGpa: number(answers.schoolGpa), nmtScore: answers.nmtScore?.trim() ? number(answers.nmtScore) : null,
        field: answers.field!, country: answers.country === '*' ? null : answers.country!,
        language: answers.language!, level: answers.level as Preferences['level'],
        maxTuitionEur: number(answers.maxTuitionEur), monthlyLivingBudgetEur: number(answers.monthlyLivingBudgetEur),
      })
      window.scrollTo(0, 0)
      return
    }
    const issues: Draft = {}
    for (const key of fields[step]) {
      const value = answers[key]?.trim()
      if (!value) {
        if (key !== 'nmtScore') issues[key] = 'Заповни це поле.'
        continue
      }
      const n = Number(value.replace(',', '.'))
      if (key === 'schoolGpa' && (!/^\d+([.,]\d+)?$/.test(value) || n < 1 || n > 12)) issues[key] = 'Введи бал від 1 до 12.'
      if (key === 'nmtScore' && (!/^\d{3}$/.test(value) || n < 100 || n > 200)) issues[key] = 'Введи ціле число від 100 до 200.'
      if ((key === 'maxTuitionEur' || key === 'monthlyLivingBudgetEur') && !/^\d{1,10}([.,]\d{1,2})?$/.test(value)) {
        issues[key] = 'Введи суму від 0 € з точністю до цента.'
      }
    }
    if (Object.keys(issues).length) setErrors(issues)
    else move(step + 1)
  }

  function message(key: Key) {
    return errors[key] && <small role="alert" id={key + '-error'}>{errors[key]}</small>
  }

  function control(key: Key) {
    return {
      name: key, value: answers[key] ?? '', className: 'field',
      'aria-invalid': Boolean(errors[key]), 'aria-describedby': errors[key] ? key + '-error' : undefined,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => update(key, event.target.value),
    }
  }

  function select(key: Key, title: string, items: { code: string, name: string }[]) {
    return <label>{title}
      <select {...control(key)}>
        <option value="">Обери зі списку</option>
        {items.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
      </select>
      {message(key)}
    </label>
  }

  function amount(key: Key, title: string, placeholder = '') {
    return <label>{title}
      <input {...control(key)} inputMode="decimal" placeholder={placeholder} />
      {message(key)}
    </label>
  }

  if (student) return <Catalog student={student} onEdit={() => {
    setPrevious({ answers, student })
    setStudent(null)
    move(0)
    window.scrollTo(0, 0)
  }} />

  return (
    <>
      <main className="container questionnaire">
        <h1>Підбір програми</h1>
        <div className="wizard">
          <ol>
            {steps.map((label, index) => (
              <li key={label} className={index <= step ? 'reached' : ''} aria-current={step === index ? 'step' : undefined}>
                <span>{index + 1}</span>{label}
              </li>
            ))}
          </ol>
          <form noValidate onSubmit={submit}>
            <div className="progress">{summary ? 'Анкету заповнено' : `Крок ${step + 1} з 4`}</div>
            <h2 ref={heading} tabIndex={-1}>{summary ? 'Твої відповіді' : step === 0 ? 'Твоя освіта' : steps[step]}</h2>
            {step === 0 && <>
              <p>Вкажи свій клас і середній бал за 12-бальною шкалою.</p>
              <fieldset>
                <legend>Клас або статус</legend>
                <div className="choices">
                  {Object.entries(stages).map(([key, label]) => (
                    <label key={key}>
                      <input type="radio" name="educationStage" checked={answers.educationStage === key}
                        onChange={() => update('educationStage', key)} />
                      {label}
                    </label>
                  ))}
                </div>
                {message('educationStage')}
              </fieldset>
              <div className="pair">
                {amount('schoolGpa', 'Середній бал табеля')}
                {amount('nmtScore', 'Бал НМТ (за наявності)', 'Ще не знаю')}
              </div>
              <p>Якщо результатів НМТ ще немає, залиш поле порожнім.</p>
            </>}
            {(step === 1 || step === 2 || summary) && !options && (error
              ? <button type="button" onClick={retry}>Завантажити довідники ще раз</button>
              : <p role="status">Завантажуємо довідники…</p>)}
            {step === 1 && options && (options.fields.length ? <>
              {select('field', 'Напрям навчання', options.fields)}
              {select('country', 'Бажана країна', [{ code: '*', name: 'Усі країни' }, ...options.countries])}
            </> : <p>У каталозі ще немає напрямів для підбору.</p>)}
            {step === 2 && options && <>
              {select('language', 'Мова навчання', options.languages)}
              {select('level', 'Твій рівень за шкалою CEFR', levels.map(code => ({ code, name: code })))}
            </>}
            {step === 3 && <div className="pair">
              {amount('maxTuitionEur', 'Навчання за рік, €')}
              {amount('monthlyLivingBudgetEur', 'Проживання за місяць, €')}
            </div>}
            {summary && options && <>
              <p>{stages[answers.educationStage as keyof typeof stages]} · Середній бал {answers.schoolGpa} · НМТ {answers.nmtScore || 'не вказано'}</p>
              <p>{options.fields.find(f => f.code === answers.field)?.name} · {answers.country === '*' ? 'Усі країни' : options.countries.find(c => c.code === answers.country)?.name}</p>
              <p>{options.languages.find(l => l.code === answers.language)?.name} · {answers.level}</p>
              <p>Навчання до {answers.maxTuitionEur} € на рік. Проживання до {answers.monthlyLivingBudgetEur} € на місяць.</p>
            </>}
            <div className="wizard-actions">
              {step > 0 && <button type="button" onClick={() => move(step - 1)}>Назад</button>}
              {previous ? <button type="button" onClick={() => {
                setDraft({ step: 4, answers: previous.answers })
                setStudent(previous.student)
                setPrevious(undefined)
              }}>Скасувати</button> : (step === 0 || editingProfile) &&
                <button type="button" onClick={() => navigate(editingProfile ? '/profile' : '/')}>Скасувати</button>}
              {summary && <button className="button primary">Показати результати</button>}
              {!summary && <button className="button primary" disabled={(step === 1 && !options?.fields.length) || (step === 2 && !options?.languages.length)}>
                {step === 3 ? 'Перевірити відповіді' : 'Далі'}
              </button>}
            </div>
          </form>
        </div>
      </main>
      <HelpFooter />
    </>
  )
}
