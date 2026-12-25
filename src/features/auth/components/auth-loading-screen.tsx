import { Coffee } from 'lucide-react'

import { LoadingState } from '@/components/common/loading-state'

export function AuthLoadingScreen() {
  return (
    <div className="bg-background flex min-h-svh flex-col items-center justify-center px-4">
      <StaticLogo />
      <p className="text-muted-foreground mt-6 text-sm">Checking your session…</p>
      <LoadingState className="mt-4" rows={1} />
    </div>
  )
}

function StaticLogo() {
  return (
    <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
      <Coffee className="size-6" aria-hidden />
    </div>
  )
}