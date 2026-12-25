import { Coffee, PanelLeftClose, PanelLeftOpen } from 'lucide-react'

import { NotificationBell } from '@/components/layout/notification-bell'
import { Link, useLocation } from 'react-router-dom'

import { getSidebarSectionsForRole, isNavActive } from '@/config/navigation'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

type AppSidebarProps = {
  collapsed: boolean
  onToggleCollapsed: () => void
}

export function AppSidebar({ collapsed, onToggleCollapsed }: AppSidebarProps) {
  const { pathname } = useLocation()
  const { role } = useAuth()

  if (!role) {
    return null
  }

  const sections = getSidebarSectionsForRole(role)

  return (
    <aside
      className={cn(
        'border-border bg-sidebar text-sidebar-foreground hidden h-svh shrink-0 flex-col border-r transition-[width] duration-200 md:flex',
        collapsed ? 'w-[4.25rem]' : 'w-60',
      )}
    >
      <div
        className={cn(
          'flex h-14 items-center gap-2 border-b border-transparent px-3',
          collapsed ? 'justify-center' : 'justify-between',
        )}
      >
        <Link
          to="/dashboard"
          className="text-sidebar-foreground focus-visible:ring-sidebar-ring flex items-center gap-2 rounded-md px-1 outline-none focus-visible:ring-2"
        >
          <Coffee className="text-primary size-5 shrink-0" aria-hidden />
          {!collapsed ? (
            <span className="text-sm font-semibold tracking-tight">BrewTrack</span>
          ) : null}
        </Link>
        <div className="flex items-center gap-1">
          {!collapsed ? <NotificationBell /> : null}
          {!collapsed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onToggleCollapsed}
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="size-4" />
            </Button>
          ) : null}
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-4 overflow-y-auto p-2">
        {sections.map((section) => (
          <div key={section.label} className="space-y-1">
            {!collapsed ? (
              <p className="text-muted-foreground px-2 text-[0.65rem] font-medium tracking-wide uppercase">
                {section.label}
              </p>
            ) : (
              <Separator className="my-1" />
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = isNavActive(pathname, item.href)
                const Icon = item.icon
                return (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      title={collapsed ? item.title : undefined}
                      className={cn(
                        'focus-visible:ring-sidebar-ring flex min-h-9 items-center gap-2 rounded-lg px-2.5 text-sm outline-none focus-visible:ring-2',
                        collapsed && 'justify-center px-0',
                        active
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                          : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60',
                        item.emphasize &&
                          !active &&
                          'text-primary hover:text-primary',
                      )}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden />
                      {!collapsed ? <span className="truncate">{item.title}</span> : null}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {collapsed ? (
        <div className="border-border border-t p-2">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="mx-auto flex"
            onClick={onToggleCollapsed}
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="size-4" />
          </Button>
        </div>
      ) : null}
    </aside>
  )
}