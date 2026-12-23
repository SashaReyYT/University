import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { getAuth } from './auth'
import './auth.css'

export function AuthView({ register = false, inline = false }: { register?: boolean, inline?: boolean }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email')).trim()
    const password = String(data.get('password'))
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Введи коректну електронну адресу.')
    if (!password) return setError('Введи пароль.')
    if (register && password.length < 8) return setError('Пароль має містити щонайменше 8 символів.')
    setBusy(true)
    setError('')
    try {
      if (!register) {
        const { error } = await getAuth().signInWithPassword({ email, password })
        if (error) setError('Не вдалося увійти. Перевір адресу, пароль і підтвердження пошти.')
        else if (!inline) navigate('/', { replace: true })
        return
      }
      const result = await getAuth().signUp({
        email, password, options: { emailRedirectTo: location.origin + '/auth/confirm' },
      })
      if (result.error) {
        setError(result.error.status === 429 ? 'Забагато спроб. Спробуй пізніше.'
          : 'Не вдалося зареєструватися. Перевір адресу й пароль.')
        return
      }
      setNotice(result.data.session ? 'Реєстрацію завершено.' :
        'Перевір пошту. Відкрий посилання для підтвердження в цьому браузері.')
    } catch {
      setError('Сервіс тимчасово недоступний. Спробуй ще раз.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-panel">
      <h1>{register ? 'Реєстрація' : 'Вхід'}</h1>
      {notice ? <p role="status">{notice}</p> : (
        <form onSubmit={submit} noValidate>
          <label>Електронна пошта
            <input className="field" name="email" type="email" autoComplete="email" required />
          </label>
          <label>Пароль
            <input className="field" name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="button primary" disabled={busy}>{register ? 'Зареєструватися' : 'Увійти'}</button>
        </form>
      )}
      <p>{register ? <Link to="/login">Увійти</Link> : <Link to="/register">Зареєструватися</Link>}</p>
      {!register && <p><Link to="/forgot">Забув пароль?</Link></p>}
      <Link to="/catalog">До каталогу</Link>
    </main>
  )
}

export function Confirmation() {
  const [message, setMessage] = useState('Перевіряємо посилання…')
  useEffect(() => {
    const code = new URLSearchParams(location.search).get('code')
    history.replaceState(history.state, '', location.pathname)
    async function confirm() {
      try {
        if (code) {
          const result = await getAuth().exchangeCodeForSession(code)
          if (result.data.session) return setMessage('Електронну пошту підтверджено.')
        }
      } catch {
        setMessage('Сервіс тимчасово недоступний.')
        return
      }
      setMessage('Не вдалося підтвердити адресу. Перевір посилання та відкрий його в браузері реєстрації.')
    }
    confirm()
  }, [])
  return (
    <main className="auth-panel">
      <h1>Підтвердження пошти</h1>
      <p role="status">{message}</p>
      <Link to="/catalog">До каталогу</Link>
    </main>
  )
}
