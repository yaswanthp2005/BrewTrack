import type { LocationFormValues } from '@/features/locations/lib/location-schemas'
import { getSupabase } from '@/lib/supabase'
import { toUserDbMessage } from '@/lib/supabase/errors'
import type { Tables } from '@/types/database'

export type Location = Tables<'locations'>

export type LocationsListFilters = {
  search: string
  includeInactive: boolean
}

export async function fetchActiveLocations(): Promise<Location[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('locations')
    .select('*')
    .eq('is_active', true)
    .order('name', { ascending: true })

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load locations.'))
  }

  return data ?? []
}

export async function fetchLocations(
  filters: LocationsListFilters,
): Promise<Location[]> {
  const supabase = getSupabase()
  let query = supabase.from('locations').select('*').order('name', { ascending: true })

  if (!filters.includeInactive) {
    query = query.eq('is_active', true)
  }

  const search = filters.search.trim()
  if (search) {
    const pattern = `%${search.replace(/[%_\\]/g, '\\$&')}%`
    query = query.or(
      `name.ilike.${pattern},city.ilike.${pattern},state.ilike.${pattern},address.ilike.${pattern}`,
    )
  }

  const { data, error } = await query

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load locations.'))
  }

  return data ?? []
}

export async function createLocation(
  values: LocationFormValues,
): Promise<Location> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('locations')
    .insert({
      name: values.name.trim(),
      address: values.address?.trim() || null,
      city: values.city?.trim() || null,
      state: values.state?.trim() || null,
      country: values.country?.trim() || null,
      is_active: true,
    })
    .select()
    .single()

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to create location.'))
  }

  return data
}

export async function updateLocation(
  id: string,
  values: LocationFormValues,
): Promise<Location> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('locations')
    .update({
      name: values.name.trim(),
      address: values.address?.trim() || null,
      city: values.city?.trim() || null,
      state: values.state?.trim() || null,
      country: values.country?.trim() || null,
    })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to update location.'))
  }

  return data
}

export async function deactivateLocation(id: string): Promise<void> {
  const supabase = getSupabase()
  const { error } = await supabase
    .from('locations')
    .update({ is_active: false })
    .eq('id', id)

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to deactivate location.'))
  }
}