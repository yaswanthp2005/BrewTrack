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

export async function updateOwnProfile(input: {
  fullName: string
}): Promise<UserProfile> {
  const supabase = getSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('You must be signed in.')
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({ full_name: input.fullName.trim() || null })
    .eq('id', user.id)
    .select()
    .single()

  if (error) {
    throw error
  }

  return data
}