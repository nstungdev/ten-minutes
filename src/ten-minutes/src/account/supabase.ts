import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// Where the client keeps the session in localStorage.
export const SESSION_KEY = 'ten-minutes.session'

// Null when the app is not connected to a Supabase project. It then works without accounts.
export const supabase = url && publishableKey
  ? createClient(url, publishableKey, {
      auth: { storageKey: SESSION_KEY },
      // Without a limit, a request that is never answered would never be reported as not saved.
      db: { timeout: 20_000 },
    })
  : null

export type Auth = NonNullable<typeof supabase>['auth']
