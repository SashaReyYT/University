import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { privateRequest, useUser } from './session'
import { draftKey, stages, type Preferences } from './preferences'
import { groups, specialties, uaCode, uaTitle } from './uaFields'
import topics from './interests.json' with { type: 'json' }
import type { FilterOptions } from '../server/programmes'
import { useOptions } from './useOptions'

export function SaveProfile({ student }: { student: Preferences }) {
  const user = useUser()
  const [state, setState] = useState<'idle' | 'pending' | 'saved' | 'error'>('idle')
  if (!user) return null
  async function save() {
    if (!user) return
    setState('pending')
    try {
      await privateRequest(user.id, 'profile', 'PUT', student)
      setState('saved')
    } catch {
      setState('error')
    }
  }
  return <div className="profile-save">
    {state === 'saved' ? <Link to="/profile">Анкету збережено. Переглянути</Link> :
      <button disabled={state === 'pending'} onClick={save}>Зберегти анкету</button>}
    {state === 'error' && <p role="alert">Не вдалося зберегти анкету. Спробуй ще раз.</p>}
  </div>
}

export function Profile() {
  const user = useUser()
  return <main className="auth-panel">
    <h1>Моя анкета</h1>
    {user === undefined ? <p>Завантажуємо…</p> : user
      ? <SavedAnswers key={user.id} owner={user.id} />
      : <Link to="/login">Увійти</Link>}
  </main>
}

function SavedAnswers({ owner }: { owner: string }) {
  const navigate = useNavigate()
  const [student, setStudent] = useState<Preferences | 'outdated' | null>()
  const [error, setError] = useState(false)
  const { options } = useOptions('questionnaire')
  useEffect(() => {
    privateRequest<Preferences | 'outdated' | null>(owner, 'profile').then(setStudent).catch(() => setError(true))
  }, [owner])

  if (error) return <p role="alert">Не вдалося завантажити анкету.</p>
  if (student === undefined) return <p>Завантажуємо…</p>
  if (!student) return <><p>Збереженої анкети ще немає.</p><Link to="/questionnaire">Пройти підбір</Link></>
  function edit() {
    if (!student || student === 'outdated') return
    const subjects = topics[student.field as keyof typeof topics]?.subjects ?? {}
    const subjectGrades = Object.fromEntries(Object.entries(student.subjectGrades ?? {}).filter(([k]) => Object.hasOwn(subjects, k)))
    sessionStorage.setItem(draftKey, JSON.stringify({ step: 0, answers: { ...student, subjectGrades } }))
    navigate('/questionnaire', { state: { editProfile: true } })
  }

  async function clear() {
    if (!window.confirm('Очистити збережену анкету й чернетку? Акаунт і обране залишаться.')) return
    try {
      await privateRequest(owner, 'profile', 'DELETE')
      sessionStorage.removeItem(draftKey)
      navigate('/catalog', { replace: true })
    } catch {
      setError(true)
    }
  }
  if (student === 'outdated') return <>
    <p>Попередня анкета має іншу шкалу, клас або ступінь. Пройди нову анкету, щоб отримати підбір для школярів.</p>
    <Link to="/questionnaire">Пройти підбір</Link>
    <button type="button" onClick={clear}>Очистити анкету</button>
  </>
  return <>
    <AnswerSummary student={student} options={options} />
    <div className="profile-actions">
      <button className="button primary" onClick={edit}>Редагувати анкету</button>
      <button className="button" onClick={clear}>Очистити анкету</button>
    </div>
  </>
}

const regions = new Intl.DisplayNames('uk', { type: 'region' })

export function AnswerSummary({ student: a, options }: { student: Preferences, options?: FilterOptions }) {
  const code = uaCode(a.subInterests)
  const topic = topics[a.field as keyof typeof topics]
  const names = (items: Record<string, string>, ids: string[]) => ids.map(id => items[id] ?? id).join(', ')
  const label = (key: 'countries' | 'fields' | 'languages', code: string) => options?.[key].find(o => o.code === code)?.name ?? (key === 'countries' ? regions.of(code) : code)
  return <>
    <p>{stages[a.educationStage]}</p>
    <p>{a.targetCountries?.map(c => label('countries', c)).join(', ') || 'Усі країни'}</p>
    <p>{Object.entries(a.languages ?? {}).map(([code, level]) => label('languages', code) + ' ' + level).join(', ')}</p>
    {code ? <p>{specialties[code]?.name ?? groups[code]}</p>
      : <p>{label('fields', a.field)} · {names(topic?.interests ?? {}, a.subInterests ?? []) || 'Усі спеціальності'}</p>}
    {uaTitle(a.subInterests) && <p>{uaTitle(a.subInterests)}</p>}
    <p>{!code && <>Середній бал {a.schoolGpa} з 12 · </>}НМТ {a.nmtScore ?? 'не вказано'}</p>
    {!code && Object.entries(a.subjectGrades ?? {}).filter(([key]) => Object.hasOwn(topic?.subjects ?? {}, key)).map(([id, grade]) => <p key={id}>{names(topic?.subjects ?? {}, [id])} — {grade}</p>)}
    <p>Навчання до {a.maxTuitionEur} € на рік. Проживання до {a.monthlyLivingBudgetEur} € на місяць.</p>
  </>
}
