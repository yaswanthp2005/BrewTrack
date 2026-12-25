import { z } from 'zod'

const optionalTrimmed = z.string().trim().optional().or(z.literal(''))

export const locationFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Location name must be at least 2 characters.')
    .max(120, 'Location name is too long.'),
  address: optionalTrimmed,
  city: optionalTrimmed,
  state: optionalTrimmed,
  country: optionalTrimmed,
})

export type LocationFormValues = z.infer<typeof locationFormSchema>