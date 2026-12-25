import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import { getSupabasePublishableKey, parseEnv } from '@/lib/env'
import type { Database } from '@/types/database'

let client: SupabaseClient<Database> | undefined

/**
 * Returns the browser Supabase client (singleton). Uses the publishable or anon key only — never use secret/service_role keys in frontend code.
 */
export function getSupabase(): SupabaseClient<Database> {
  if (!client) {
    const env = parseEnv()
    client = createClient<Database>(
      env.VITE_SUPABASE_URL,
      getSupabasePublishableKey(env),
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      },
    )
  }
  return client
}