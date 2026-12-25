export const CLEANING_INTERVAL_PRESETS = ['daily', 'weekly', 'monthly', 'custom'] as const

export type CleaningIntervalPreset = (typeof CLEANING_INTERVAL_PRESETS)[number]

export const INTERVAL_PRESET_LABELS: Record<CleaningIntervalPreset, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  custom: 'Custom (days)',
}

export function presetToDefaultDays(preset: CleaningIntervalPreset): number {
  switch (preset) {
    case 'daily':
      return 1
    case 'weekly':
      return 7
    case 'monthly':
      return 30
    default:
      return 7
  }
}