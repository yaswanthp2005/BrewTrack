import { Coffee } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { useAuth } from '@/features/auth/hooks/use-auth'
import { FormTextField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'

type LoginLocationState = {
  redirectTo?: string
  reason?: string
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn, errorMessage, clearError, isAuthenticated } = useAuth()
  const state = (location.state ?? {}) as LoginLocationState

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (state.reason === 'inactive') {
      toast.error('Account deactivated', {
        description: 'Contact your administrator for access.',
      })
    }
  }, [state.reason])

  useEffect(() => {
    if (errorMessage) {
      toast.error(errorMessage)
      clearError()
    }
  }, [errorMessage, clearError])

  useEffect(() => {
    if (isAuthenticated) {
      navigate(state.redirectTo ?? '/dashboard', { replace: true })
    }
  }, [isAuthenticated, navigate, state.redirectTo])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    const result = await signIn(email, password)
    setSubmitting(false)

    if (!result.ok) {
      if (result.message) {
        toast.error(result.message)
      }
      return
    }

    toast.success('Signed in')
    navigate(state.redirectTo ?? '/dashboard', { replace: true })
  }

  return (
    <div className="bg-background flex min-h-svh flex-col">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-12">
        <LoginHeader />
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <FormTextField
            id="email"
            name="email"
            type="email"
            label="Work email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
          />
          <FormTextField
            id="password"
            name="password"
            type="password"
            label="Password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="text-right">
            <Link
              to="/forgot-password"
              className="text-primary text-sm font-medium hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Button type="submit" className="h-10 w-full" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        <p className="text-muted-foreground mt-8 text-center text-xs leading-relaxed">
          BrewTrack is for invited company accounts only. Ask an administrator to
          provision your access.
        </p>
      </div>
    </div>
  )
}

function LoginHeader() {
  return (
    <header className="text-center">
      <div className="bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-xl">
        <Coffee className="size-6" aria-hidden />
      </div>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">BrewTrack</h1>
      <p className="text-muted-foreground mt-2 text-sm">
        Sign in to manage machines across your locations.
      </p>
    </header>
  )
}