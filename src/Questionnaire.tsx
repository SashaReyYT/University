import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { degrees, draftKey, levels, sat, scales, stages, type Preferences } from './preferences'
import { useOptions } from './useOptions'
import { HelpFooter } from './Home'
import { Catalog } from './Catalog'
import { AnswerSummary } from './Profile'
import topics from './interests.json'
import './questionnaire.css'

const steps = ['Клас і статус', 'Ступінь', 'Країни', 'Мови', 'Напрям', 'Оцінки', 'Бюджет']
const questions = [
  'У якому ти класі або який маєш статус?', 'Який ступінь плануєш здобути?', 'Де хочеш навчатися?',
  'Якими мовами володієш?', 'Яка спеціальність тебе цікавить?', 'Які в тебе оцінки?',
  'Який бюджет тобі підходить?', 'Перевір відповіді',
]
type Draft = { step: number, answers: Partial<Preferences> }
const toggle = (list: string[], code: string) => list.includes(code) ? list.filter(x => x !== code) : [...list, code]

function restore(): Draft {
  try {
    const saved = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null')
    if (Number.isInteger(saved?.step) && saved.step >= 0 && saved.step <= steps.length && saved.answers) return saved
  } catch { /* Сховище може бути недоступним. */ }
  return { step: 0, answers: { gradingScale: 'ua_12', satStatus: 'not_taken' } }
}

export function Questionnaire() {
  const navigate = useNavigate()
  const editing = useLocation().state?.editProfile === true
  const { options, error, retry } = useOptions(true)
  const { options: available } = useOptions()
  const [{ step, answers: a }, setDraft] = useState(restore)
  const [student, setStudent] = useState<Preferences>()
  const [previous, setPrevious] = useState<Preferences>()
  const [extra, setExtra] = useState<string[]>([])
  const heading = useRef<HTMLHeadingElement>(null)
  const summary = step === steps.length
  const countries = a.targetCountries ?? []
  const interests = a.subInterests ?? []
  const languages = a.languages ?? {}
  const topic = topics[a.field as keyof typeof topics]
  const [, min, max] = scales[a.gradingScale ?? 'ua_12']
  const update = (change: Partial<Preferences>) => setDraft({ step, answers: { ...a, ...change } })
  const move = (step: number) => setDraft({ step, answers: a })

  useEffect(() => {
    if (!previous && !editing) {
      try { sessionStorage.setItem(draftKey, JSON.stringify({ step, answers: a })) } catch { /* Без збереження. */ }
    }
  }, [step, a, previous, editing])
  useEffect(() => { heading.current?.focus() }, [step])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!summary) return move(step + 1)
    if (editing) navigate('/questionnaire', { replace: true })
    const [language, level] = Object.entries(languages)[0]
    setStudent({ ...a, language, level, country: countries[0] ?? null, nmtScore: a.nmtScore ?? null } as Preferences)
    setPrevious(undefined)
    window.scrollTo(0, 0)
  }

  function choices(key: 'educationStage' | 'degreeLevel' | 'satStatus', labels: Record<string, string>) {
    return <div className="choices">{Object.entries(labels).map(([id, label]) =>
      <label key={id}><input type="radio" required name={key} checked={a[key] === id}
        onChange={() => update(key === 'satStatus' ? { satStatus: id as Preferences['satStatus'], satScore: null } : { [key]: id })} />{label}</label>)}</div>
  }

  function number(key: string, label: string, low: number, high: number, optional = false, subject = false) {
    const value = subject ? a.subjectGrades?.[key] : a[key as keyof Preferences]
    return <label>{label}<input className="field" type="number" name={key} value={String(value ?? '')}
      required={!optional} min={low} max={high} step={key === 'satScore' || key === 'nmtScore' ? 1 : 0.01}
      onChange={e => {
        const n = e.target.value === '' ? undefined : e.target.valueAsNumber
        if (!subject) return update({ [key]: n })
        const subjectGrades = { ...a.subjectGrades }
        if (n === undefined) delete subjectGrades[key]
        else subjectGrades[key] = n
        update({ subjectGrades })
      }} /></label>
  }

  if (student) return <Catalog student={student} onEdit={() => {
    setPrevious(student)
    setStudent(undefined)
    move(0)
  }} />
  if (!options) return <main className="container questionnaire">{error
    ? <button onClick={retry}>Завантажити варіанти ще раз</button> : 'Завантажуємо анкету…'}</main>

  const suggested = countries.map(code => new Intl.Locale('und-' + code).maximize().language)
  const shown = new Set(['en', ...suggested, ...Object.keys(languages), ...extra])
  return <>
    <main className="container questionnaire">
      <h1>Підбір програми</h1>
      <div className="wizard">
        <ol>{steps.map((label, i) => <li key={label} className={i <= step ? 'reached' : ''} aria-current={i === step ? 'step' : undefined}>
          <span>{i + 1}</span>{label}</li>)}</ol>
        <form onSubmit={submit}>
          <div className="progress">{summary ? 'Анкету заповнено' : `Крок ${step + 1} із ${steps.length}`}</div>
          <h2 ref={heading} tabIndex={-1}>{questions[step]}</h2>
          {step === 0 && choices('educationStage', stages)}
          {step === 1 && <>
            {choices('degreeLevel', degrees)}
            {a.degreeLevel === 'master' && <p>Для вступу потрібен диплом бакалавра або еквівалент.</p>}
          </>}
          {step === 2 && <>
            <p>Обери кілька країн або залиш усі. Вони матимуть пріоритет у підборі.</p>
            {available && <p>Перевірені програми є тут — {available.countries.map(c => c.name).join(', ') || 'ще немає даних'}.</p>}
            <div className="choices">
              <label><input type="checkbox" checked={!countries.length} onChange={() => update({ targetCountries: [] })} />Усі країни</label>
              {options.countries.map(({ code, name }) => <label key={code}>
                <input type="checkbox" checked={countries.includes(code)} onChange={() => update({ targetCountries: toggle(countries, code) })} />{name}</label>)}
            </div>
          </>}
          {step === 3 && <>
            <p>Вибери рівень хоча б однієї мови за шкалою CEFR. За потреби додай інші мови.</p>
            {options.languages.filter(l => shown.has(l.code)).map(({ code, name }) => <label key={code}>{name}
              <select className="field" name={code} value={languages[code] ?? ''} onChange={e => {
                const next = { ...languages }
                if (e.target.value) next[code] = e.target.value as Preferences['level']
                else delete next[code]
                update({ languages: next })
              }}>
                <option value="">Не володію</option>
                {levels.map(l => <option key={l}>{l}</option>)}
              </select></label>)}
            <label>Додати мову<select className="field" value="" onChange={e => setExtra([...extra, e.target.value])}>
              <option value="" disabled>Обери мову</option>
              {options.languages.filter(l => !shown.has(l.code)).map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select></label>
          </>}
          {step === 4 && <>
            <label>Напрям навчання<select className="field" name="field" required value={a.field ?? ''}
              onChange={e => update({ field: e.target.value, subInterests: [], subjectGrades: {} })}>
              <option value="">Обери напрям</option>
              {options.fields.map(f => <option key={f.code} value={f.code}>{f.name}
                {available && !available.fields.some(x => x.code === f.code) && ' (поки без програм)'}</option>)}
            </select></label>
            {topic && <fieldset><legend>Що саме цікавить? Залиш порожнім для всього напряму.</legend>
              <div className="choices">{Object.entries(topic.interests).map(([id, name]) => <label key={id}>
                <input type="checkbox" checked={interests.includes(id)} onChange={() => update({ subInterests: toggle(interests, id) })} />{name}</label>)}</div>
            </fieldset>}
          </>}
          {step === 5 && <>
            <label>Шкала оцінювання<select name="gradingScale" className="field" value={a.gradingScale}
              onChange={e => update({ gradingScale: e.target.value as Preferences['gradingScale'], schoolGpa: undefined, subjectGrades: {} })}>
              {Object.entries(scales).map(([k, [name]]) => <option key={k} value={k}>{name}</option>)}
            </select></label>
            <div className="pair">{number('schoolGpa', 'Середній бал', min, max)}{number('nmtScore', 'НМТ (за наявності)', 100, 200, true)}</div>
            <p>Оцінки з предметів і SAT можна зберегти для порівняння з умовами вступу. Вони не впливають на відсоток.</p>
            <div className="pair">{Object.entries(topic?.subjects ?? {}).map(([id, name]) =>
              <div key={id}>{number(id, name, min, max, true, true)}</div>)}</div>
            <fieldset><legend>Чи складаєш SAT?</legend>{choices('satStatus', sat)}</fieldset>
            {a.satStatus !== 'not_taken' && number('satScore', a.satStatus === 'has_score' ? 'Результат SAT' : 'Цільовий бал SAT', 400, 1600)}
          </>}
          {step === 6 && <div className="pair">
            {number('maxTuitionEur', 'Навчання на рік, €', 0, 9999999999.99)}
            {number('monthlyLivingBudgetEur', 'Проживання на місяць, €', 0, 9999999999.99)}
          </div>}
          {summary && <AnswerSummary student={a as Preferences} options={options} />}
          <div className="wizard-actions">
            {step > 0 && <button type="button" onClick={() => move(step - 1)}>Назад</button>}
            {previous ? <button type="button" onClick={() => {
              setDraft({ step: steps.length, answers: previous })
              setStudent(previous)
              setPrevious(undefined)
            }}>Скасувати</button> : step === 0 && <button type="button" onClick={() => navigate(editing ? '/profile' : '/')}>Скасувати</button>}
            <button className="button primary" disabled={step === 3 && !Object.keys(languages).length}>
              {summary ? 'Показати результати' : step === 6 ? 'Перевірити відповіді' : 'Далі'}
            </button>
          </div>
        </form>
      </div>
    </main>
    <HelpFooter />
  </>
}
