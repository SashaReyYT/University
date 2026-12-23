import { createContext, useContext } from 'react'
import type { User } from '@supabase/supabase-js'
import { getAuth } from './auth'

export const Session = createContext<User | null | undefined>(undefined)
export const useUser = () => useContext(Session)

export async function privateRequest<T>(owner: string, path: string, method = 'GET', body?: unknown): Promise<T> {
  const { data } = await getAuth().getSession()
  if (data.session?.user.id !== owner) throw new Error('Session changed')
  const response = await fetch('/api/me/' + path, {
    method,
    headers: { Authorization: 'Bearer ' + data.session.access_token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error('Request failed')
  return response.json()
}
