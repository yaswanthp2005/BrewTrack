import { Coffee } from 'lucide-react'

import { Button } from '@/components/ui/button'

export function HomePage() {
  return (
    <div className="flex flex-col gap-6 py-4">
      <div className="flex flex-col gap-2">
        <BrandIcon />
        <h1 className="text-2xl font-semibold tracking-tight">BrewTrack</h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Coffee machine maintenance across your locations. Project shell is
          ready — features will live under <code className="text-xs">src/features</code>.
        </p>
      </div>
      <Button type="button" className="w-full sm:w-auto">
        Get started
      </Button>
    </div>
  )
}

function BrandIcon() {
  return (
    <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
      <Coffee className="size-6" aria-hidden />
    </div>
  )
}