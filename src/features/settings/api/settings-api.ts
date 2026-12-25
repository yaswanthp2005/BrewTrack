import { getSupabase } from '@/lib/supabase'
import { toUserDbMessage } from '@/lib/supabase/errors'
import type { Tables } from '@/types/database'
import type { Database } from '@/types/database'

export type AppSettings = Tables<'app_settings'>
export type NotificationType = Database['public']['Enums']['notification_type']

export async function fetchAppSettings(): Promise<AppSettings> {
  const supabase = getSupabase()
  const { data, error } = await supabase.from('app_settings').select('*').eq('id', 1).single()

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load application settings.'))
  }

  return data
}

export async function updateAppSettings(input: {
  organizationName: string
  supportEmail: string | null
  defaultTimezone: string
}): Promise<void> {
  const supabase = getSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { error } = await supabase
    .from('app_settings')
    .update({
      organization_name: input.organizationName.trim(),
      support_email: input.supportEmail?.trim() || null,
      default_timezone: input.defaultTimezone.trim() || 'UTC',
      updated_by: user?.id ?? null,
    })
    .eq('id', 1)

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to save application settings.'))
  }
}

export async function fetchNotificationPreferences(): Promise<
  { notification_type: NotificationType; in_app_enabled: boolean }[]
> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('notification_preferences')
    .select('notification_type, in_app_enabled')

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load notification preferences.'))
  }

  return data ?? []
}

export async function saveNotificationPreference(
  notificationType: NotificationType,
  inAppEnabled: boolean,
): Promise<void> {
  const supabase = getSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('You must be signed in.')
  }

  const { error } = await supabase.from('notification_preferences').upsert(
    {
      user_id: user.id,
      notification_type: notificationType,
      in_app_enabled: inAppEnabled,
    },
    { onConflict: 'user_id,notification_type' },
  )

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to save preference.'))
  }
}