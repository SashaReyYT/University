import { createContext, useContext, useEffect, useState } from 'react'

const key = 'comparison-v1'
export const limit = 4
const Context = createContext<{ ids: string[], toggle: (id: string) => void } | null>(null)
export const useComparison = () => useContext(Context)!

function restore(): string[] {
  try {
    const data: unknown = JSON.parse(sessionStorage.getItem(key) ?? '[]')
    if (Array.isArray(data) && data.every(id => typeof id === 'string' && /^[\w.-]{1,100}$/.test(id))) {
      return [...new Set<string>(data)].slice(0, limit)
    }
  } catch { /* Use the in-memory selection if storage is unavailable. */ }
  return []
}

export function ComparisonProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState(restore)
  useEffect(() => {
    try { sessionStorage.setItem(key, JSON.stringify(ids)) } catch { /* In-memory only. */ }
  }, [ids])
  function toggle(id: string) {
    setIds(list => list.includes(id) ? list.filter(value => value !== id)
      : list.length < limit ? [...list, id] : list)
  }
  return <Context.Provider value={{ ids, toggle }}>{children}</Context.Provider>
}

export function CompareChoice({ id }: { id: string }) {
  const { ids, toggle } = useComparison()
  const selected = ids.includes(id)
  const full = !selected && ids.length >= limit
  return (
    <label className="compare-choice">
      <input type="checkbox" checked={selected} disabled={full} onChange={() => toggle(id)} />
      Порівняти
      {full && <small>Уже вибрано 4. Зніми одну позначку.</small>}
    </label>
  )
}
