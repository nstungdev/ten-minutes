import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// Null when the app is not connected to a Supabase project. It then works without accounts.
export const supabase = url && publishableKey ? createClient(url, publishableKey) : null
