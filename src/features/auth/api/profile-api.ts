import { getSupabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'

export type UserProfile = Tables<'profiles'>

export async function fetchProfileByUserId(
  userId: string,
): Promise<UserProfile | null> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    throw error
  }

  return data
}