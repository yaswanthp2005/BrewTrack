import { createBrowserRouter, Navigate } from 'react-router-dom'

import { AppShell } from '@/components/layout/app-shell'
import { LoginPage } from '@/features/auth/pages/login-page'
import { DashboardPage } from '@/features/dashboard/pages/dashboard-page'
import { MachineDetailPage } from '@/features/machines/pages/machine-detail-page'
import { MachineNewPage } from '@/features/machines/pages/machine-new-page'
import { MachinesListPage } from '@/features/machines/pages/machines-list-page'
import { ProfilePage } from '@/features/profile/pages/profile-page'
import { ScanPage } from '@/features/scan/pages/scan-page'
import { SettingsPage } from '@/features/settings/pages/settings-page'
import { SectionPlaceholder } from '@/components/common/section-placeholder'
import {
  AlertCircle,
  ClipboardList,
  MapPin,
  Wrench,
} from 'lucide-react'

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'machines', element: <MachinesListPage /> },
      { path: 'machines/new', element: <MachineNewPage /> },
      { path: 'machines/:id', element: <MachineDetailPage /> },
      { path: 'scan', element: <ScanPage /> },
      {
        path: 'cleaning-logs',
        element: (
          <SectionPlaceholder
            title="Cleaning logs"
            description="History of completed cleaning across machines."
            icon={ClipboardList}
          />
        ),
      },
      {
        path: 'maintenance',
        element: (
          <SectionPlaceholder
            title="Maintenance"
            description="Scheduled service and maintenance records."
            icon={Wrench}
          />
        ),
      },
      {
        path: 'issues',
        element: (
          <SectionPlaceholder
            title="Issues"
            description="Open machine issues and resolution tracking."
            icon={AlertCircle}
          />
        ),
      },
      {
        path: 'locations',
        element: (
          <SectionPlaceholder
            title="Locations"
            description="Sites and buildings where machines are installed."
            icon={MapPin}
          />
        ),
      },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <Navigate to="/dashboard" replace /> },
    ],
  },
])