import { getSupabase } from '@/lib/supabase'
import { toUserDbMessage } from '@/lib/supabase/errors'
import type { Tables } from '@/types/database'

export type MachineModel = Tables<'machine_models'>

export async function fetchMachineModels(): Promise<MachineModel[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('machine_models')
    .select('*')
    .order('brand')
    .order('model_name')

  if (error) {
    throw new Error(toUserDbMessage(error, 'Unable to load machine models.'))
  }

  return data ?? []
}

export async function findMachineModelByBrandModel(
  brand: string,
  modelName: string,
): Promise<MachineModel | null> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('machine_models')
    .select('*')
    .eq('brand', brand.trim())
    .eq('model_name', modelName.trim())
    .maybeSingle()

  if (error) {
    throw error
  }

  return data
}

export async function upsertMachineModelForMachine(input: {
  brand: string
  modelName: string
  cleaningIntervalDays: number
}): Promise<MachineModel> {
  const brand = input.brand.trim()
  const modelName = input.modelName.trim()

  const existing = await findMachineModelByBrandModel(brand, modelName)
  if (existing) {
    if (
      existing.default_cleaning_interval_days !== input.cleaningIntervalDays
    ) {
      const supabase = getSupabase()
      const { data, error } = await supabase
        .from('machine_models')
        .update({ default_cleaning_interval_days: input.cleaningIntervalDays })
        .eq('id', existing.id)
        .select()
        .single()

      if (error) {
        throw new Error(
          toUserDbMessage(
            error,
            'Unable to update the machine model cleaning interval.',
          ),
        )
      }
      return data
    }
    return existing
  }

  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('machine_models')
    .insert({
      brand,
      model_name: modelName,
      default_cleaning_interval_days: input.cleaningIntervalDays,
    })
    .select()
    .single()

  if (error) {
    throw new Error(
      toUserDbMessage(error, 'Unable to create the machine model.'),
    )
  }

  return data
}