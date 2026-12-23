import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { getAuth } from './auth'

type Stage = 'request' | 'sent' | 'checking' | 'expired' | 'password' | 'done'

export function Recovery({ reset = false }: { reset?: boolean }) {
  const [stage, setStage] = useState<Stage>(reset ? 'checking' : 'request')
  const [owner, setOwner] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!reset) return
    const code = new URLSearchParams(location.search).get('code')
    history.replaceState(history.state, '', location.pathname)
    async function checkLink() {
      try {
        if (code) {
          const { data } = await getAuth().exchangeCodeForSession(code)
          if (data.session && 'redirectType' in data && data.redirectType === 'recovery') {
            setOwner(data.session.user.id)
            setStage('password')
            return
          }
        }
        setStage('expired')
      } catch {
        setError('Не вдалося перевірити посилання. Запроси новий лист.')
        setStage('request')
      }
    }
    checkLink()
  }, [reset])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError('')
    setBusy(true)
    try {
      if (stage === 'request') {
        const email = String(form.get('email')).trim()
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Введи коректну електронну адресу.')
        const { error } = await getAuth().resetPasswordForEmail(email, {
          redirectTo: location.origin + '/auth/recovery',
        })
        if (error) return setError('Не вдалося надіслати лист. Спробуй трохи пізніше.')
        setStage('sent')
      } else if (stage === 'password') {
        const password = String(form.get('password'))
        if (password.length < 8) return setError('Пароль має містити щонайменше 8 символів.')
        const auth = getAuth()
        const { data } = await auth.getSession()
        if (!owner || data.session?.user.id !== owner) return setStage('expired')
        const { error } = await auth.updateUser({ password })
        if (error?.status === 401 || error?.status === 403) return setStage('expired')
        if (error) return setError('Не вдалося змінити пароль. Спробуй інший пароль.')
        const result = await auth.signOut({ scope: 'local' })
        if (result.error) setError('Сесію не закрито. Вийди через меню профілю.')
        setStage('done')
      }
    } catch {
      setError('Сервіс тимчасово недоступний. Спробуй ще раз.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-panel">
      <h1>Відновлення доступу</h1>
      {stage === 'checking' && <p role="status">Перевіряємо посилання…</p>}
      {stage === 'expired' && <>
        <p>Посилання недійсне або застаріле.</p>
        <p><Link to="/forgot">Запросити новий лист</Link></p>
      </>}
      {stage === 'sent' && <p role="status">Якщо акаунт існує, лист надіслано. Відкрий посилання в цьому браузері.</p>}
      {stage === 'done' && <p role="status">Пароль змінено. Увійди з новим паролем.</p>}
      {(stage === 'request' || stage === 'password') && (
        <form onSubmit={submit} noValidate>
          {stage === 'request' ? (
            <label>Електронна пошта
              <input className="field" name="email" type="email" autoComplete="email" required />
            </label>
          ) : (
            <label>Новий пароль
              <input className="field" name="password" type="password" autoComplete="new-password" required />
            </label>
          )}
          <button className="button primary" disabled={busy}>
            {stage === 'request' ? 'Надіслати лист' : 'Змінити пароль'}
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      <p><Link to="/login">Увійти</Link></p>
    </main>
  )
}
