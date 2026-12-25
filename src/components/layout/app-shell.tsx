import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { toast } from 'sonner'

import { AppSidebar } from '@/components/layout/app-sidebar'
import { BottomNav } from '@/components/layout/bottom-nav'

type ShellLocationState = {
  unauthorized?: boolean
}

export function AppShell() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const state = location.state as ShellLocationState | null
    if (state?.unauthorized) {
      toast.error('You do not have access to that page.')
      window.history.replaceState({}, document.title)
    }
  }, [location.state])

  return (
    <div className="bg-background flex min-h-svh w-full overflow-x-hidden">
      <AppSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() => setSidebarCollapsed((c) => !c)}
      />
      <div className="flex min-h-svh min-w-0 flex-1 flex-col">
        <div className="flex flex-1 flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-0">
          <div className="mx-auto w-full max-w-lg flex-1 px-4 py-5 md:max-w-3xl md:px-8 md:py-8 lg:max-w-4xl">
            <Outlet />
          </div>
        </div>
        <BottomNav />
      </div>
    </div>
  )
}