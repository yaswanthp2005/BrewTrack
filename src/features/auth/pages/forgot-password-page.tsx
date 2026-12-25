import { Coffee } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { requestPasswordReset } from '@/features/auth/api/auth-api'
import { FormTextField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    const result = await requestPasswordReset(email)
    setSubmitting(false)

    if (!result.ok) {
      toast.error(result.message)
      return
    }

    setSent(true)
    toast.success('Check your email', {
      description: 'If an account exists for that address, reset instructions were sent.',
    })
  }

  return (
    <div className="bg-background flex min-h-svh flex-col">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-12">
        <header className="text-center">
          <div className="bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-xl">
            <Coffee className="size-6" aria-hidden />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">
            Reset password
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Enter your work email and we&apos;ll send a secure reset link.
          </p>
        </header>

        {sent ? (
          <div className="border-border bg-card mt-8 rounded-lg border p-4 text-center text-sm">
            <p className="text-muted-foreground">
              Follow the link in your email to choose a new password, then return here
              to sign in.
            </p>
            <Button variant="outline" className="mt-4 w-full" asChild>
              <Link to="/login">Back to sign in</Link>
            </Button>
          </div>
        ) : (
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
            <Button type="submit" className="h-10 w-full" disabled={submitting}>
              {submitting ? 'Sending…' : 'Send reset link'}
            </Button>
          </form>
        )}

        {!sent ? (
          <p className="text-muted-foreground mt-6 text-center text-sm">
            <Link to="/login" className="text-primary font-medium hover:underline">
              Back to sign in
            </Link>
          </p>
        ) : null}
      </div>
    </div>
  )
}