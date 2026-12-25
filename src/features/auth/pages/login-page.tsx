import { Coffee } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { FormTextField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    toast.message('Sign-in is not connected yet', {
      description: 'Auth will use Supabase in a future milestone.',
    })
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
          <Button type="submit" className="h-10 w-full">
            Sign in
          </Button>
        </form>
        <p className="text-muted-foreground mt-6 text-center text-xs">
          <Link
            to="/dashboard"
            className="text-primary font-medium hover:underline"
          >
            Continue to app preview
          </Link>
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