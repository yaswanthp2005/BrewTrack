import { Coffee } from 'lucide-react'
import { Link } from 'react-router-dom'

export function AppHeader() {
  return (
    <header className="border-border bg-background/95 supports-backdrop-filter:bg-background/80 sticky top-0 z-10 border-b backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-lg items-center gap-2 px-4 md:max-w-3xl md:px-6">
        <Link
          to="/"
          className="focus-visible:ring-ring flex items-center gap-2 rounded-md outline-none focus-visible:ring-2"
        >
          <Coffee className="size-5 shrink-0" aria-hidden />
          <span className="text-sm font-semibold tracking-tight">BrewTrack</span>
        </Link>
      </div>
    </header>
  )
}