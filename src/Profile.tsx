import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { privateRequest, useUser } from './session'
import { draftKey, stages, type Preferences } from './preferences'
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
  const [student, setStudent] = useState<Preferences | null>()
  const [error, setError] = useState(false)
  const { options } = useOptions()
  useEffect(() => {
    privateRequest<Preferences | null>(owner, 'profile').then(setStudent).catch(() => setError(true))
  }, [owner])

  if (error) return <p role="alert">Не вдалося завантажити анкету.</p>
  if (student === undefined) return <p>Завантажуємо…</p>
  if (!student) return <><p>Збереженої анкети ще немає.</p><Link to="/questionnaire">Пройти підбір</Link></>
  const field = options?.fields.find(f => f.code === student.field)?.name ?? student.field
  const country = options?.countries.find(c => c.code === student.country)?.name ?? student.country
  const language = options?.languages.find(l => l.code === student.language)?.name ?? student.language
  function edit() {
    if (!student) return
    const answers = Object.fromEntries(Object.entries(student).map(([key, value]) =>
      [key, String(value ?? (key === 'country' ? '*' : ''))]))
    sessionStorage.setItem(draftKey, JSON.stringify({ step: 0, answers }))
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
  return <>
    <p>{stages[student.educationStage]} · Середній бал {student.schoolGpa} · НМТ {student.nmtScore ?? 'не вказано'}</p>
    <p>{field} · {country ?? 'Усі країни'}</p>
    <p>{language} · {student.level}</p>
    <p>Навчання до {student.maxTuitionEur} € на рік. Проживання до {student.monthlyLivingBudgetEur} € на місяць.</p>
    <div className="profile-actions">
      <button className="button primary" onClick={edit}>Редагувати анкету</button>
      <button className="button" onClick={clear}>Очистити анкету</button>
    </div>
  </>
}
