import { useEffect, useState } from 'react'
import { SESSION_KEY, supabase } from './supabase.ts'

// Returns the email of the signed-in user, null when signed out, or undefined until the stored session is read.
export function useUser() {
  const [user, setUser] = useState<string | null | undefined>(supabase ? undefined : null)

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      // Without a connection, an expired session is not given here, but it stays stored and the user is still signed in.
      const stored = session ?? JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null')
      setUser(stored ? stored.user.email : null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return user
}
