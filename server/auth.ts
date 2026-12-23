import { createClient } from '@supabase/supabase-js'

export async function verifiedOwner(authorization?: string) {
  const token = /^Bearer (\S+)$/i.exec(authorization ?? '')?.[1]
  if (!token) return null
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('Missing Supabase configuration')
  const { auth } = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data, error } = await auth.getUser(token)
  if (error && (!error.status || error.status >= 500)) throw error
  return data.user?.id ?? null
}
