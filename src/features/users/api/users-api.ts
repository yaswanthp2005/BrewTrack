import { getSupabase } from '@/lib/supabase'
import { toUserDbMessage } from '@/lib/supabase/errors'
import type { Tables, TablesUpdate } from '@/types/database'
import type { UserRole } from '@/features/auth/lib/roles'

export type AdminUserRow = Tables<'profiles'>

export type UsersListFilters = {
  search: string
  includeInactive: boolean
}

export async function fetchUsersForAdmin(
  filters: UsersListFilters,
): Promise<AdminUserRow[]> {
  const supabase = getSupabase()
  let query = supabase
    .from('profiles')
    .select('*')
    .order('full_name', { ascending: true, nullsFirst: false })
    .order('email', { ascending: true })

  if (!filters.includeInactive) {
    query = query.eq('is_active', true)
  }

  const search = filters.search.trim()
  if (search) {
    const pattern = `%${search.replace(/[%_\\]/g, '\\$&')}%`
    query = query.or(`email.ilike.${pattern},full_name.ilike.${pattern}`)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load users.'))
  }

  return data ?? []
}

export async function adminUpdateUser(
  userId: string,
  patch: {
    fullName?: string | null
    role?: UserRole
    isActive?: boolean
  },
): Promise<AdminUserRow> {
  const supabase = getSupabase()
  const update: TablesUpdate<'profiles'> = {}
  if (patch.fullName !== undefined) {
    update.full_name = patch.fullName?.trim() || null
  }
  if (patch.role !== undefined) {
    update.role = patch.role
  }
  if (patch.isActive !== undefined) {
    update.is_active = patch.isActive
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(update)
    .eq('id', userId)
    .select()
    .single()

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to update user.'))
  }

  return data
}