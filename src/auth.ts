import { createClient } from '@supabase/supabase-js'

function createAuth() {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('Не налаштовано Supabase Auth')
  return createClient(url, key, {
    auth: { flowType: 'pkce', detectSessionInUrl: false },
  }).auth
}

let auth: ReturnType<typeof createAuth>

export function getAuth() {
  return auth ??= createAuth()
}
