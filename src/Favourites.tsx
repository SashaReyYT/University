import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { privateRequest, useUser } from './session'
import { AuthView } from './AuthView'

type State = {
  ids: string[]
  pending: string[]
  failed: boolean
  loading: boolean
  toggle: (id: string) => Promise<void>
}

const Context = createContext<State | null>(null)
export const useFavourites = () => useContext(Context)!

export function FavouritesProvider({ children }: { children: React.ReactNode }) {
  const owner = useUser()?.id
  const [saved, setSaved] = useState<{ owner: string, ids: string[], failed?: boolean }>()
  const [pending, setPending] = useState<string[]>([])
  const current = saved?.owner === owner ? saved : undefined
  const ids = current?.ids ?? []

  useEffect(() => {
    setSaved(undefined)
    setPending([])
    if (!owner) return
    let active = true
    privateRequest<string[]>(owner, 'favourites')
      .then(ids => { if (active) setSaved({ owner, ids }) })
      .catch(() => { if (active) setSaved({ owner, ids: [], failed: true }) })
    return () => { active = false }
  }, [owner])

  async function toggle(id: string) {
    if (!owner || !current || pending.includes(id)) return
    const remove = ids.includes(id)
    setPending(list => [...list, id])
    try {
      await privateRequest(owner, 'favourites?programmeId=' + encodeURIComponent(id), remove ? 'DELETE' : 'PUT')
      setSaved(old => old?.owner === owner ? {
        owner, ids: remove ? old.ids.filter(item => item !== id) : [id, ...old.ids.filter(item => item !== id)],
      } : old)
    } finally {
      setPending(list => list.filter(item => item !== id))
    }
  }

  return <Context.Provider value={{ ids, pending, failed: !!current?.failed, loading: !!owner && !current, toggle }}>
    {children}
  </Context.Provider>
}

export function Bookmark({ id }: { id: string }) {
  const user = useUser()
  const { ids, pending, loading, failed, toggle } = useFavourites()
  const dialog = useRef<HTMLDialogElement>(null)
  const [prompt, setPrompt] = useState(false)
  useEffect(() => {
    if (user) setPrompt(false)
    else if (prompt) dialog.current?.showModal()
  }, [prompt, user])
  const [error, setError] = useState(false)
  const saved = ids.includes(id)

  async function click() {
    if (!user) return setPrompt(true)
    setError(false)
    try { await toggle(id) } catch { setError(true) }
  }

  return <>
    <button className="bookmark" aria-pressed={saved} disabled={loading || failed || pending.includes(id) || user === undefined}
      onClick={click} aria-label={saved ? 'Вилучити з обраного' : 'Додати в обране'}>
      <svg width="20" height="22" viewBox="0 0 20 22" stroke="currentColor" strokeWidth="1.7"
        fill={saved ? 'currentColor' : 'none'} aria-hidden="true">
        <path d="M4 2h12v17l-6-4-6 4z" />
      </svg>
    </button>
    {(error || failed) && <span role="alert">Не вдалося оновити обране.</span>}
    {prompt && !user && <dialog ref={dialog} onClose={() => setPrompt(false)} className="bookmark-login" aria-label="Вхід для збереження">
      <button onClick={() => dialog.current?.close()}>Закрити</button>
      <p>Увійди, потім натисни закладку, щоб зберегти програму.</p>
      <AuthView inline />
    </dialog>}
  </>
}
