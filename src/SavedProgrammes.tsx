import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { ProgrammePage } from '../server/programmes'
import { useFavourites, Bookmark } from './Favourites'
import { ProgrammeCard } from './ProgrammeCard'
import { privateRequest, useUser } from './session'

export function SavedProgrammes() {
  const user = useUser()
  const { ids, loading, failed } = useFavourites()
  return (
    <main className="container catalog saved">
      <h1>Обрані програми</h1>
      {user === undefined || loading ? <p>Завантажуємо…</p>
        : !user ? <p><Link to="/login">Увійди</Link>, щоб переглянути збережені програми.</p>
        : failed ? <p role="alert">Не вдалося завантажити обране.</p>
        : ids.length ? <SavedList key={user.id} owner={user.id} />
        : <p>Тут ще немає програм. Натисни закладку в каталозі, щоб зберегти програму.</p>}
      <Link to="/catalog">До каталогу</Link>
    </main>
  )
}

function SavedList({ owner }: { owner: string }) {
  const { ids } = useFavourites()
  const [items, setItems] = useState<ProgrammePage['items']>()
  const [error, setError] = useState(false)
  useEffect(() => {
    privateRequest<ProgrammePage['items']>(owner, 'favourites?view=cards')
      .then(setItems).catch(() => setError(true))
  }, [owner])
  if (error) return <p role="alert">Не вдалося завантажити програми.</p>
  if (!items) return <p>Завантажуємо…</p>
  const byId = new Map(items.map(item => [item.id, item]))
  return ids.map(id => {
    const item = byId.get(id)
    return item ? <ProgrammeCard key={id} programme={item} /> : (
      <article key={id} className="programme">
        <h2>Програма недоступна</h2>
        <Bookmark id={id} />
      </article>
    )
  })
}
