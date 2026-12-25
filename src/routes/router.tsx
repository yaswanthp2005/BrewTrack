import type { ReactNode } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'

import { AppShell } from '@/components/layout/app-shell'
import { GuestRoute } from '@/features/auth/components/guest-route'
import {
  ProtectedRoute,
  RequirePermission,
  RoleRoute,
} from '@/features/auth/components/protected-route'
import { ForgotPasswordPage } from '@/features/auth/pages/forgot-password-page'
import { LoginPage } from '@/features/auth/pages/login-page'
import { UpdatePasswordPage } from '@/features/auth/pages/update-password-page'
import { DashboardPage } from '@/features/dashboard/pages/dashboard-page'
import { MachineDetailPage } from '@/features/machines/pages/machine-detail-page'
import { MachineEditPage } from '@/features/machines/pages/machine-edit-page'
import { MachineNewPage } from '@/features/machines/pages/machine-new-page'
import { MachinesListPage } from '@/features/machines/pages/machines-list-page'
import { LocationsPage } from '@/features/locations/pages/locations-page'
import { ProfilePage } from '@/features/profile/pages/profile-page'
import { ScanPage } from '@/features/scan/pages/scan-page'
import { ScanResolvePage } from '@/features/scan/pages/scan-resolve-page'
import { CleaningLogsPage } from '@/features/cleaning/pages/cleaning-logs-page'
import { MachineCleaningPage } from '@/features/cleaning/pages/machine-cleaning-page'
import { SettingsPage } from '@/features/settings/pages/settings-page'
import { IssuesListPage } from '@/features/issues/pages/issues-list-page'
import { IssueDetailPage } from '@/features/issues/pages/issue-detail-page'
import { ReportIssuePage } from '@/features/issues/pages/report-issue-page'
import { MaintenancePage } from '@/features/maintenance/pages/maintenance-page'
import { NotificationsPage } from '@/features/notifications/pages/notifications-page'
import { CleaningSchedulesPage } from '@/features/cleaning/pages/cleaning-schedules-page'

function withRole(element: ReactNode) {
  return <RoleRoute>{element}</RoleRoute>
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: (
      <GuestRoute>
        <LoginPage />
      </GuestRoute>
    ),
  },
  {
    path: '/forgot-password',
    element: (
      <GuestRoute>
        <ForgotPasswordPage />
      </GuestRoute>
    ),
  },
  {
    path: '/update-password',
    element: <UpdatePasswordPage />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: withRole(<DashboardPage />) },
      { path: 'machines', element: withRole(<MachinesListPage />) },
      {
        path: 'machines/new',
        element: (
          <RequirePermission permission="route:machines-manage">
            <MachineNewPage />
          </RequirePermission>
        ),
      },
      {
        path: 'machines/:id/edit',
        element: (
          <RequirePermission permission="route:machines-manage">
            <MachineEditPage />
          </RequirePermission>
        ),
      },
      {
        path: 'machines/:id/clean',
        element: (
          <RequirePermission permission="action:submit-cleaning">
            <MachineCleaningPage />
          </RequirePermission>
        ),
      },
      {
        path: 'machines/:id/report-issue',
        element: (
          <RequirePermission permission="action:report-issues">
            <ReportIssuePage />
          </RequirePermission>
        ),
      },
      { path: 'machines/:id', element: withRole(<MachineDetailPage />) },
      { path: 'scan/:machineCode', element: withRole(<ScanResolvePage />) },
      { path: 'scan', element: withRole(<ScanPage />) },
      { path: 'cleaning-logs', element: withRole(<CleaningLogsPage />) },
      { path: 'maintenance', element: withRole(<MaintenancePage />) },
      { path: 'issues', element: withRole(<IssuesListPage />) },
      { path: 'issues/:id', element: withRole(<IssueDetailPage />) },
      { path: 'notifications', element: withRole(<NotificationsPage />) },
      {
        path: 'cleaning-schedules',
        element: (
          <RequirePermission permission="action:manage-schedules">
            <CleaningSchedulesPage />
          </RequirePermission>
        ),
      },
      { path: 'locations', element: withRole(<LocationsPage />) },
      { path: 'profile', element: withRole(<ProfilePage />) },
      { path: 'settings', element: withRole(<SettingsPage />) },
      { path: '*', element: <Navigate to="/dashboard" replace /> },
    ],
  },
])