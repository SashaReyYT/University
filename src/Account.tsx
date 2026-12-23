import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import type { User } from '@supabase/supabase-js'
import { getAuth } from './auth'
import { draftKey } from './preferences'

export function Account() {
  const [user, setUser] = useState<User | null>()
  useEffect(() => {
    try {
      const { data } = getAuth().onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT') sessionStorage.removeItem(draftKey)
        setUser(session?.user ?? null)
      })
      return () => data.subscription.unsubscribe()
    } catch {
      setUser(null)
    }
  }, [])

  if (user === undefined) return <span />
  if (!user) return (
    <Link className="button login" to="/login">
      <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <circle cx="10" cy="7" r="3.5" />
        <path d="M3 18v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2" />
      </svg>
      Увійти
    </Link>
  )
  return <ProfileMenu key={user.id} user={user} />
}

function ProfileMenu({ user }: { user: User }) {
  const [failed, setFailed] = useState(false)
  const navigate = useNavigate()

  async function logout() {
    const { error } = await getAuth().signOut({ scope: 'local' })
    if (error) setFailed(true)
    else navigate('/', { replace: true })
  }

  return (
    <details className="account">
      <summary className="button login">Профіль</summary>
      <div>
        <p>{user.email}</p>
        {failed && <p role="alert">Вийти не вдалося. Спробуй ще раз.</p>}
        <button onClick={logout}>Вийти</button>
      </div>
    </details>
  )
}
