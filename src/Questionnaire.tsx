import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { draftKey, levels, readDraft, stages, type Draft, type Preferences } from './preferences'
import { useOptions } from './useOptions'
import { HelpFooter } from './Home'
import { codes, examples, groups, programCounts, specialties, uaChoice, uaCode, uaTitle } from './uaFields'
import { Catalog } from './Catalog'
import { AnswerSummary } from './Profile'
import topics from './interests.json' with { type: 'json' }
import './questionnaire.css'

const UaProgram = lazy(() => import('./UaProgram'))
const Ukraine = lazy(() => import('./Ukraine'))
const steps = ['Клас', 'Країни', 'Мови', 'Напрям', 'Оцінки', 'Бюджет']
const questions = [
  'У якому ти класі?', 'Де хочеш навчатися?',
  'Якими іноземними мовами володієш?', 'Яка спеціальність тебе цікавить?', 'Які в тебе оцінки?',
  'Який бюджет тобі підходить?', 'Перевір відповіді',
]
const toggle = (list: string[], code: string) => list.includes(code) ? list.filter(x => x !== code) : [...list, code]

function restore(): Draft {
  try { return readDraft(JSON.parse(sessionStorage.getItem(draftKey) ?? 'null')) }
  catch { return { step: 0, answers: {} } }
}

export function Questionnaire() {
  const navigate = useNavigate()
  const editing = useLocation().state?.editProfile === true
  const { options, error, retry } = useOptions('questionnaire')
  const [{ step, answers: a }, setDraft] = useState(restore)
  const [student, setStudent] = useState<Preferences>()
  const [previous, setPrevious] = useState<Preferences>()
  const [extra, setExtra] = useState<string[]>([])
  const heading = useRef<HTMLHeadingElement>(null)
  const summary = step === steps.length
  const countries = a.targetCountries?.filter(code => options?.countries.some(c => c.code === code)) ?? []
  const changed = countries.length !== (a.targetCountries?.length ?? 0)
  const interests = a.subInterests ?? []
  const languages = a.languages ?? {}
  const topic = topics[a.field as keyof typeof topics]
  function count(field: string, interest?: string) {
    return options?.specialties.reduce((sum, p) =>
      p.fieldOfStudy === field && (!interest || p.subField === interest) ? sum + p._count : sum, 0)
  }
  const update = (change: Partial<Preferences>) => setDraft({ step, answers: { ...a, ...change } })
  const move = (step: number) => setDraft({ step, answers: a })

  useEffect(() => {
    if (!previous && !editing) {
      try { sessionStorage.setItem(draftKey, JSON.stringify({ step, answers: a })) } catch {}
    }
  }, [step, a, previous, editing])
  useEffect(() => { heading.current?.focus() }, [step])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!summary) return move(step + 1)
    if (editing) navigate('/questionnaire', { replace: true })
    const first = Object.entries(languages)[0]
    if (!first) return move(2)
    const [language, level] = first
    const grades = domestic ? { schoolGpa: null, subjectGrades: {} } : {}
    setStudent({ ...a, ...grades, targetCountries: countries, language, level, country: countries[0] ?? null, nmtScore: a.nmtScore ?? null } as Preferences)
    setPrevious(undefined)
    window.scrollTo(0, 0)
  }

  function number(key: string, label: string, low: number, high: number, subject = false) {
    const value = subject ? a.subjectGrades?.[key] : a[key as keyof Preferences]
    return <label>{label}<input className="field" type="number" name={key} value={String(value ?? '')}
      required={key !== 'nmtScore'} min={low} max={high} step={key === 'nmtScore' ? 1 : 0.01}
      onChange={e => {
        const n = e.target.value === '' ? undefined : e.target.valueAsNumber
        if (!subject) return update({ [key]: n })
        const subjectGrades = { ...a.subjectGrades }
        if (n === undefined) delete subjectGrades[key]
        else subjectGrades[key] = n
        update({ subjectGrades })
      }} /></label>
  }

  function budget(key: 'maxTuitionEur' | 'monthlyLivingBudgetEur', title: string, limits: number[], amounts: number[]) {
    const value = a[key]
    const [middle, high] = limits
    const ranges = [`менше ${middle} €`, `від ${middle} €`, `від ${high} €`]
    return <fieldset>
      <legend>{title}</legend>
      {domestic && key === 'maxTuitionEur' && <label>
        <input type="checkbox" checked={value === 0} onChange={e => update({ maxTuitionEur: e.target.checked ? 0 : undefined })} /> Тільки бюджет
      </label>}
      <div className="choices">{['Мінімальний', 'Середній', 'Високий'].map((name, i) =>
        <button type="button" key={name} onClick={() => update({ [key]: amounts[i] })}
          aria-pressed={value != null && !(domestic && key === 'maxTuitionEur' && value === 0) && i === Number(value >= middle) + Number(value >= high)}>
          {name}<span>{ranges[i]}</span>
        </button>)}</div>
      {number(key, 'Власна сума, €', 0, 9999999999.99)}
    </fieldset>
  }

  const directory = options?.ukraineDirectoryOnly && countries.includes('UA')
  const domestic = directory && countries.length === 1
  const code = uaCode(interests)
  const group = specialties[code]?.group ?? code
  function selectCountries(next: string[]) {
    const changedMode = domestic !== (options?.ukraineDirectoryOnly && next.length === 1 && next[0] === 'UA')
    update({ targetCountries: next, ...(changedMode && uaChoice('')) })
  }

  function editAnswers() {
    if (domestic) navigate('/questionnaire', { replace: true })
    setPrevious(student)
    setStudent(undefined)
    move(0)
  }
  if (student && domestic) return <Ukraine onEdit={editAnswers} student={student} />
  if (student) return <Catalog student={student} onEdit={editAnswers} />
  if (!options) return <main className="container questionnaire">{error
    ? <button onClick={retry}>Завантажити варіанти ще раз</button> : 'Завантажуємо анкету…'}</main>

  const suggested = countries.map(code => new Intl.Locale('und-' + code).maximize().language)
  const shown = new Set(['en', ...suggested, ...Object.keys(languages), ...extra])
  return <>
    <main className="container questionnaire">
      <h1>Підбір програми</h1>
      <div className="wizard">
        <ol>{steps.map((label, i) => <li key={label} className={i <= step ? 'reached' : ''} aria-current={i === step ? 'step' : undefined}>
          <span>{i + 1}</span>{domestic && i === 4 ? 'НМТ' : label}</li>)}</ol>
        <form onSubmit={submit}>
          <div className="progress">{summary ? 'Анкету заповнено' : `Крок ${step + 1} із ${steps.length}`}</div>
          <h2 ref={heading} tabIndex={-1}>{domestic && step === 4 ? 'Який у тебе бал НМТ?' : questions[step]}</h2>
          {step === 0 && <>
            <p>Для школярів з України, які планують вступати після 11 класу.</p>
            <div className="choices">{Object.entries(stages).map(([id, label]) =>
              <label key={id}><input type="radio" required name="educationStage" checked={a.educationStage === id}
                onChange={() => update({ educationStage: id as Preferences['educationStage'] })} />{label}</label>)}</div>
          </>}
          {changed && (step === 1 || summary) && <p>Деякі країни з попередньої анкети пропущено, бо в них зараз немає відкритих наборів.</p>}
          {step === 1 && <>
            <p>Обери кілька країн або залиш усі. Вони матимуть пріоритет у підборі.</p>
            {directory && <p>Для України поки є лише дані минулих років. {countries.length === 1
              ? 'Покажемо програми за обраною галуззю та спеціальністю.'
              : 'Українські програми можна переглянути окремо на сторінці результатів.'}</p>}
            <div className="choices">
              <label><input type="checkbox" checked={!countries.length} onChange={() => selectCountries([])} />Усі країни</label>
              {options.countries.map(({ code, name }) => <label key={code}>
                <input type="checkbox" checked={countries.includes(code)} onChange={() => selectCountries(toggle(countries, code))} />{name}</label>)}
            </div>
          </>}
          {step === 2 && <>
            <p>Вибери рівень хоча б однієї мови. A1–A2 — початковий, B1–B2 — самостійне володіння, C1–C2 — вільне.</p>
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
          {step === 3 && domestic && <>
            <label>Галузь знань<select className="field" name="group" required value={group}
              onChange={e => update(uaChoice(e.target.value))}>
              <option value="">Обери галузь</option>
              {Object.entries(groups).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select></label>
            <p>{group ? examples[group] : 'Не знаєш, до якої галузі належить спеціальність? Обери її одразу зі списку нижче.'}</p>
            <label>Спеціальність<select className="field" name="specialty" value={code === group ? '' : code}
              onChange={e => update(uaChoice(e.target.value || group))}>
              <option value="">{group ? 'Усі спеціальності галузі' : 'Знайди спеціальність за назвою'}</option>
              {codes.filter(id => programCounts[id] && (!group || specialties[id].group === group)).map(id =>
                <option key={id} value={id}>{specialties[id].name} · {programCounts[id]}</option>)}
            </select></label>
            {specialties[code] && <Suspense fallback={null}>
              <UaProgram code={code} value={uaTitle(interests)} onChange={title =>
                update({ subInterests: title ? ['ua.' + code, 'uaTitle:' + title] : ['ua.' + code] })} />
            </Suspense>}
            <p>Число біля спеціальності показує кількість програм після 11 класу у 2025 році.</p>
          </>}
          {step === 3 && !domestic && <>
            <label>Напрям навчання<select className="field" name="field" required value={a.field ?? ''}
              onChange={e => update({ field: e.target.value, subInterests: [], subjectGrades: {} })}>
              <option value="">Обери напрям</option>
              {options.fields.map(f => <option key={f.code} value={f.code}>{f.name} · {count(f.code)}</option>)}
            </select></label>
            {topic && <fieldset><legend>Що саме цікавить? Залиш порожнім для всього напряму.</legend>
              <div className="choices">{Object.entries(topic.interests).map(([id, name]) => <label key={id}>
                <input type="checkbox" checked={interests.includes(id)} onChange={() => update({ subInterests: toggle(interests, id) })} />
                {name} · {count(a.field!, id)}</label>)}</div>
              <p>Число поруч — кількість програм бакалаврату. Якщо обереш спеціальність, покажемо тільки її програми.</p>
            </fieldset>}
          </>}
          {step === 4 && domestic && <>
            {number('nmtScore', 'Бал НМТ від 100 до 200', 100, 200)}
            <p>Без НМТ можна переглянути програми й бали вступу без відсотка відповідності.</p>
          </>}
          {step === 4 && !domestic && <>
            <p>Вкажи оцінки за 12-бальною шкалою. НМТ можна пропустити.</p>
            <div className="pair">{number('schoolGpa', 'Середній бал', 1, 12)}{number('nmtScore', 'НМТ (за наявності)', 100, 200)}</div>
            <p>Вкажи оцінку з кожного профільного предмета.</p>
            <div className="pair">{Object.entries(topic?.subjects ?? {}).map(([id, name]) =>
              <div key={id}>{number(id, name, 1, 12, true)}</div>)}</div>
          </>}
          {step === 5 && <>
            <p>Обери орієнтир або впиши власні суми. Межі умовні, це не ціни університетів.</p>
            {budget('maxTuitionEur', 'Навчання на рік', [5000, 12000], [4000, 8000, 15000])}
            {budget('monthlyLivingBudgetEur', 'Проживання на місяць', [500, 900], [400, 700, 1100])}
            {a.maxTuitionEur != null && a.monthlyLivingBudgetEur != null &&
              <p role="status">Разом на рік — {(a.maxTuitionEur + 12 * a.monthlyLivingBudgetEur).toLocaleString('uk-UA')} €</p>}
          </>}
          {summary && <AnswerSummary student={{ ...a, targetCountries: countries } as Preferences} options={options} />}
          <div className="wizard-actions">
            {step > 0 && <button type="button" onClick={() => move(step - 1)}>Назад</button>}
            {previous ? <button type="button" onClick={() => {
              setDraft({ step: steps.length, answers: previous })
              setStudent(previous)
              setPrevious(undefined)
            }}>Скасувати</button> : step === 0 && <button type="button" onClick={() => navigate(editing ? '/profile' : '/')}>Скасувати</button>}
            <button className="button primary" disabled={step === 2 && !Object.keys(languages).length}>
              {summary ? 'Показати результати' : step === 5 ? 'Перевірити відповіді' : 'Далі'}
            </button>
          </div>
        </form>
      </div>
    </main>
    <HelpFooter />
  </>
}
