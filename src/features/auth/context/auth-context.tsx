import type { Session, User } from '@supabase/supabase-js'
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import {
  signInWithPassword as apiSignIn,
  signOut as apiSignOut,
  getSession,
  subscribeToAuthChanges,
} from '@/features/auth/api/auth-api'
import {
  fetchProfileByUserId,
  type UserProfile,
} from '@/features/auth/api/profile-api'
import {
  hasPermission,
  type Permission,
} from '@/features/auth/lib/permissions'
import type { UserRole } from '@/features/auth/lib/roles'
import { toUserAuthMessage } from '@/features/auth/lib/auth-errors'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'error'

export type AuthContextValue = {
  status: AuthStatus
  session: Session | null
  user: User | null
  profile: UserProfile | null
  role: UserRole | null
  errorMessage: string | null
  isLoading: boolean
  isAuthenticated: boolean
  signIn: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  hasPermission: (permission: Permission) => boolean
  clearError: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

type AuthProviderProps = {
  children: ReactNode
}

async function loadProfileForUser(
  userId: string,
): Promise<{ profile: UserProfile | null; inactive: boolean }> {
  const profile = await fetchProfileByUserId(userId)
  if (!profile) {
    return { profile: null, inactive: false }
  }
  return { profile, inactive: !profile.is_active }
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const applySignedOut = useCallback(() => {
    setSession(null)
    setUser(null)
    setProfile(null)
    setStatus('unauthenticated')
  }, [])

  const hydrateFromSession = useCallback(
    async (nextSession: Session | null) => {
      if (!nextSession?.user) {
        applySignedOut()
        return
      }

      setSession(nextSession)
      setUser(nextSession.user)
      setErrorMessage(null)

      try {
        const { profile: nextProfile, inactive } = await loadProfileForUser(
          nextSession.user.id,
        )

        if (!nextProfile) {
          await apiSignOut()
          applySignedOut()
          setErrorMessage(
            'Your account is not fully set up yet. Contact your administrator.',
          )
          return
        }

        if (inactive) {
          await apiSignOut()
          applySignedOut()
          setErrorMessage(
            'Your account has been deactivated. Contact your administrator.',
          )
          return
        }

        setProfile(nextProfile)
        setStatus('authenticated')
      } catch {
        await apiSignOut()
        applySignedOut()
        setErrorMessage(
          toUserAuthMessage(
            null,
            'Unable to load your profile. Please try signing in again.',
          ),
        )
      }
    },
    [applySignedOut],
  )

  const refreshProfile = useCallback(async () => {
    if (!user) {
      return
    }
    const { profile: nextProfile, inactive } = await loadProfileForUser(user.id)
    if (!nextProfile || inactive) {
      await apiSignOut()
      applySignedOut()
      if (inactive) {
        setErrorMessage('Your account has been deactivated. Contact your administrator.')
      }
      return
    }
    setProfile(nextProfile)
    setStatus('authenticated')
  }, [user, applySignedOut])

  useEffect(() => {
    let cancelled = false

    void (async () => {
      const { data, error } = await getSession()
      if (cancelled) {
        return
      }
      if (error) {
        setStatus('error')
        setErrorMessage(
          toUserAuthMessage(error, 'Unable to restore your session.'),
        )
        return
      }
      await hydrateFromSession(data.session)
    })()

    const subscription = subscribeToAuthChanges((event, nextSession) => {
      if (event === 'SIGNED_OUT') {
        applySignedOut()
        return
      }
      if (
        event === 'SIGNED_IN' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'INITIAL_SESSION' ||
        event === 'USER_UPDATED'
      ) {
        void hydrateFromSession(nextSession)
      }
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [hydrateFromSession, applySignedOut])

  const signIn = useCallback(
    async (email: string, password: string) => {
      setErrorMessage(null)
      const result = await apiSignIn(email, password)
      if (!result.ok) {
        return { ok: false, message: result.message }
      }
      await hydrateFromSession(result.session)
      return { ok: true }
    },
    [hydrateFromSession],
  )

  const signOut = useCallback(async () => {
    await apiSignOut()
    applySignedOut()
    setErrorMessage(null)
  }, [applySignedOut])

  const role = profile?.role ?? null

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session,
      user,
      profile,
      role,
      errorMessage,
      isLoading: status === 'loading',
      isAuthenticated: status === 'authenticated',
      signIn,
      signOut,
      refreshProfile,
      hasPermission: (permission: Permission) =>
        role !== null && hasPermission(role, permission),
      clearError: () => setErrorMessage(null),
    }),
    [
      status,
      session,
      user,
      profile,
      role,
      errorMessage,
      signIn,
      signOut,
      refreshProfile,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}