import { z } from 'zod'

const envSchema = z
  .object({
    VITE_SUPABASE_URL: z.url({
      message: 'VITE_SUPABASE_URL must be a valid URL',
    }),
    VITE_SUPABASE_PUBLISHABLE_KEY: z.string().optional(),
    VITE_SUPABASE_ANON_KEY: z.string().optional(),
  })
  .refine(
    (data) =>
      Boolean(
        data.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
          data.VITE_SUPABASE_ANON_KEY?.trim(),
      ),
    {
      message:
        'Set VITE_SUPABASE_PUBLISHABLE_KEY (sb_publishable_...) or VITE_SUPABASE_ANON_KEY in .env',
      path: ['VITE_SUPABASE_PUBLISHABLE_KEY'],
    },
  )

export type Env = z.infer<typeof envSchema>

export function parseEnv(
  raw: Record<string, unknown> = import.meta.env,
): Env {
  const result = envSchema.safeParse(raw)

  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('\n')
    throw new Error(`Invalid environment configuration:\n${formatted}`)
  }

  return result.data
}

/** Browser-safe Supabase API key (publishable preferred, legacy anon supported). */
export function getSupabasePublishableKey(env: Env): string {
  const key =
    env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    env.VITE_SUPABASE_ANON_KEY?.trim()

  if (!key) {
    throw new Error(
      'Missing VITE_SUPABASE_PUBLISHABLE_KEY or VITE_SUPABASE_ANON_KEY',
    )
  }

  return key
}