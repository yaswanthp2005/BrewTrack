import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import { parseEnv } from '@/lib/env'
import type { Database } from '@/types/database'

let client: SupabaseClient<Database> | undefined

/**
 * Returns the browser Supabase client (singleton). Uses the anon key only — never use the service role key in frontend code.
 */
export function getSupabase(): SupabaseClient<Database> {
  if (!client) {
    const env = parseEnv()
    client = createClient<Database>(
      env.VITE_SUPABASE_URL,
      env.VITE_SUPABASE_ANON_KEY,
    )
  }
  return client
}