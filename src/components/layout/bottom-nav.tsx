import { Link, useLocation } from 'react-router-dom'

import { getMobileNavItemsForRole, isNavActive } from '@/config/navigation'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { cn } from '@/lib/utils'

export function BottomNav() {
  const { pathname } = useLocation()
  const { role } = useAuth()

  if (!role) {
    return null
  }

  const mobileNavItems = getMobileNavItemsForRole(role)

  return (
    <nav
      className="border-border bg-background/95 safe-bottom fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-md md:hidden"
      aria-label="Primary"
    >
      <ul className="mx-auto flex h-16 max-w-lg items-stretch justify-around px-2">
        {mobileNavItems.map((item) => {
          const active = isNavActive(pathname, item.href)
          const Icon = item.icon

          if (item.emphasize) {
            return (
              <li key={item.href} className="flex flex-1 items-center justify-center">
                <Link
                  to={item.href}
                  className="focus-visible:ring-ring -mt-5 flex flex-col items-center gap-1 rounded-full outline-none focus-visible:ring-2"
                >
                  <span
                    className={cn(
                      'bg-primary text-primary-foreground flex size-14 items-center justify-center rounded-full',
                      active && 'ring-primary/30 ring-4',
                    )}
                  >
                    <Icon className="size-6" strokeWidth={2} aria-hidden />
                  </span>
                  <span
                    className={cn(
                      'text-[0.65rem] font-medium',
                      active ? 'text-primary' : 'text-muted-foreground',
                    )}
                  >
                    {item.title}
                  </span>
                </Link>
              </li>
            )
          }

          return (
            <li key={item.href} className="flex flex-1">
              <Link
                to={item.href}
                className={cn(
                  'focus-visible:ring-ring flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[0.65rem] font-medium outline-none focus-visible:ring-2',
                  active ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                <Icon className="size-5" strokeWidth={active ? 2.25 : 2} aria-hidden />
                {item.title}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}