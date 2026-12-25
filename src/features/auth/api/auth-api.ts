import type { AuthError, Session, User } from '@supabase/supabase-js'

import { toUserAuthMessage } from '@/features/auth/lib/auth-errors'
import { getSupabase } from '@/lib/supabase'

export type SignInResult =
  | { ok: true; session: Session; user: User }
  | { ok: false; message: string }

export type SimpleAuthResult = { ok: true } | { ok: false; message: string }

function mapAuthError(error: AuthError | null, fallback: string): string {
  return toUserAuthMessage(error, fallback)
}

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<SignInResult> {
  const supabase = getSupabase()
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })

  if (error || !data.session || !data.user) {
    return {
      ok: false,
      message: mapAuthError(error, 'Unable to sign in. Please try again.'),
    }
  }

  return { ok: true, session: data.session, user: data.user }
}

export async function signOut(): Promise<SimpleAuthResult> {
  const supabase = getSupabase()
  const { error } = await supabase.auth.signOut()

  if (error) {
    return {
      ok: false,
      message: mapAuthError(error, 'Unable to sign out. Please try again.'),
    }
  }

  return { ok: true }
}

export async function requestPasswordReset(email: string): Promise<SimpleAuthResult> {
  const supabase = getSupabase()
  const redirectTo = `${window.location.origin}/update-password`

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  })

  if (error) {
    return {
      ok: false,
      message: mapAuthError(
        error,
        'Unable to send reset instructions. Please try again.',
      ),
    }
  }

  return { ok: true }
}

export async function updatePassword(newPassword: string): Promise<SimpleAuthResult> {
  const supabase = getSupabase()
  const { error } = await supabase.auth.updateUser({ password: newPassword })

  if (error) {
    return {
      ok: false,
      message: mapAuthError(error, 'Unable to update password. Please try again.'),
    }
  }

  return { ok: true }
}

export async function getSession() {
  const supabase = getSupabase()
  return supabase.auth.getSession()
}

type AuthStateCallback = (
  event: import('@supabase/supabase-js').AuthChangeEvent,
  session: import('@supabase/supabase-js').Session | null,
) => void | Promise<void>

export function subscribeToAuthChanges(callback: AuthStateCallback) {
  const supabase = getSupabase()
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    void callback(event, session)
  })
  return data.subscription
}