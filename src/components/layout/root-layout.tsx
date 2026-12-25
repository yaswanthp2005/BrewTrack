import { Outlet } from 'react-router-dom'

import { AppHeader } from '@/components/layout/app-header'

export function RootLayout() {
  return (
    <div className="bg-background text-foreground flex min-h-svh flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-lg flex-1 px-4 pb-8 md:max-w-3xl md:px-6">
        <Outlet />
      </main>
    </div>
  )
}