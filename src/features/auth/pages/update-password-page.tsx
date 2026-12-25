import { Coffee } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { updatePassword } from '@/features/auth/api/auth-api'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { FormTextField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'

function UpdatePasswordForm() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (password.length < 8) {
      toast.error('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      toast.error('Passwords do not match.')
      return
    }

    setSubmitting(true)
    const result = await updatePassword(password)
    setSubmitting(false)

    if (!result.ok) {
      toast.error(result.message)
      return
    }

    toast.success('Password updated', {
      description: 'You can continue with your new password.',
    })
    navigate(isAuthenticated ? '/dashboard' : '/login', { replace: true })
  }

  return (
    <div className="bg-background flex min-h-svh flex-col">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-12">
        <header className="text-center">
          <div className="bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-xl">
            <Coffee className="size-6" aria-hidden />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">
            Choose a new password
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Use at least 8 characters for your BrewTrack password.
          </p>
        </header>
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <FormTextField
            id="password"
            name="password"
            type="password"
            label="New password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <FormTextField
            id="confirm"
            name="confirm"
            type="password"
            label="Confirm password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          <Button type="submit" className="h-10 w-full" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save password'}
          </Button>
        </form>
        <p className="text-muted-foreground mt-6 text-center text-sm">
          <Link to="/login" className="text-primary font-medium hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  )
}

/** Recovery links establish a session; allow access without redirecting to dashboard until password is set. */
export function UpdatePasswordPage() {
  return <UpdatePasswordForm />
}