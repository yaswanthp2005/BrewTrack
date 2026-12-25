/**
 * Maps Supabase Auth API errors to user-safe messages (no raw technical details).
 */
export function toUserAuthMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') {
    return fallback
  }

  const message =
    'message' in error && typeof error.message === 'string'
      ? error.message.toLowerCase()
      : ''

  if (message.includes('invalid login credentials')) {
    return 'Email or password is incorrect. Please try again.'
  }
  if (message.includes('email not confirmed')) {
    return 'Please confirm your email before signing in.'
  }
  if (message.includes('user is banned') || message.includes('disabled')) {
    return 'This account is not allowed to sign in. Contact your administrator.'
  }
  if (message.includes('rate limit') || message.includes('too many requests')) {
    return 'Too many attempts. Please wait a moment and try again.'
  }
  if (message.includes('session') && message.includes('expired')) {
    return 'Your session has expired. Please sign in again.'
  }
  if (message.includes('network') || message.includes('fetch')) {
    return 'Unable to reach the server. Check your connection and try again.'
  }
  if (message.includes('password') && message.includes('weak')) {
    return 'Choose a stronger password (at least 8 characters).'
  }
  if (message.includes('same') && message.includes('password')) {
    return 'Your new password must be different from the current one.'
  }

  return fallback
}