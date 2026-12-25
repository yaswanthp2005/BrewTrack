import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'

import { AppShell } from '@/components/layout/app-shell'
import { LoadingState } from '@/components/common/loading-state'
import { GuestRoute } from '@/features/auth/components/guest-route'
import {
  ProtectedRoute,
  RequirePermission,
  RoleRoute,
} from '@/features/auth/components/protected-route'
import { ForgotPasswordPage } from '@/features/auth/pages/forgot-password-page'
import { LoginPage } from '@/features/auth/pages/login-page'
import { UpdatePasswordPage } from '@/features/auth/pages/update-password-page'

const DashboardPage = lazy(() =>
  import('@/features/dashboard/pages/dashboard-page').then((m) => ({
    default: m.DashboardPage,
  })),
)
const MachinesListPage = lazy(() =>
  import('@/features/machines/pages/machines-list-page').then((m) => ({
    default: m.MachinesListPage,
  })),
)
const MachineDetailPage = lazy(() =>
  import('@/features/machines/pages/machine-detail-page').then((m) => ({
    default: m.MachineDetailPage,
  })),
)
const MachineEditPage = lazy(() =>
  import('@/features/machines/pages/machine-edit-page').then((m) => ({
    default: m.MachineEditPage,
  })),
)
const MachineNewPage = lazy(() =>
  import('@/features/machines/pages/machine-new-page').then((m) => ({
    default: m.MachineNewPage,
  })),
)
const LocationsPage = lazy(() =>
  import('@/features/locations/pages/locations-page').then((m) => ({
    default: m.LocationsPage,
  })),
)
const ProfilePage = lazy(() =>
  import('@/features/profile/pages/profile-page').then((m) => ({
    default: m.ProfilePage,
  })),
)
const ProfileEditPage = lazy(() =>
  import('@/features/profile/pages/profile-edit-page').then((m) => ({
    default: m.ProfileEditPage,
  })),
)
const ScanPage = lazy(() =>
  import('@/features/scan/pages/scan-page').then((m) => ({ default: m.ScanPage })),
)
const ScanResolvePage = lazy(() =>
  import('@/features/scan/pages/scan-resolve-page').then((m) => ({
    default: m.ScanResolvePage,
  })),
)
const CleaningLogsPage = lazy(() =>
  import('@/features/cleaning/pages/cleaning-logs-page').then((m) => ({
    default: m.CleaningLogsPage,
  })),
)
const MachineCleaningPage = lazy(() =>
  import('@/features/cleaning/pages/machine-cleaning-page').then((m) => ({
    default: m.MachineCleaningPage,
  })),
)
const CleaningSchedulesPage = lazy(() =>
  import('@/features/cleaning/pages/cleaning-schedules-page').then((m) => ({
    default: m.CleaningSchedulesPage,
  })),
)
const SettingsPage = lazy(() =>
  import('@/features/settings/pages/settings-page').then((m) => ({
    default: m.SettingsPage,
  })),
)
const NotificationPreferencesPage = lazy(() =>
  import('@/features/settings/pages/notification-preferences-page').then((m) => ({
    default: m.NotificationPreferencesPage,
  })),
)
const ApplicationSettingsPage = lazy(() =>
  import('@/features/settings/pages/application-settings-page').then((m) => ({
    default: m.ApplicationSettingsPage,
  })),
)
const UsersSettingsPage = lazy(() =>
  import('@/features/settings/pages/users-settings-page').then((m) => ({
    default: m.UsersSettingsPage,
  })),
)
const MachineModelsSettingsPage = lazy(() =>
  import('@/features/settings/pages/machine-models-settings-page').then((m) => ({
    default: m.MachineModelsSettingsPage,
  })),
)
const ChecklistsSettingsPage = lazy(() =>
  import('@/features/settings/pages/checklists-settings-page').then((m) => ({
    default: m.ChecklistsSettingsPage,
  })),
)
const AuditLogPage = lazy(() =>
  import('@/features/audit/pages/audit-log-page').then((m) => ({
    default: m.AuditLogPage,
  })),
)
const ReportsPage = lazy(() =>
  import('@/features/reports/pages/reports-page').then((m) => ({
    default: m.ReportsPage,
  })),
)
const IssuesListPage = lazy(() =>
  import('@/features/issues/pages/issues-list-page').then((m) => ({
    default: m.IssuesListPage,
  })),
)
const IssueDetailPage = lazy(() =>
  import('@/features/issues/pages/issue-detail-page').then((m) => ({
    default: m.IssueDetailPage,
  })),
)
const ReportIssuePage = lazy(() =>
  import('@/features/issues/pages/report-issue-page').then((m) => ({
    default: m.ReportIssuePage,
  })),
)
const MaintenancePage = lazy(() =>
  import('@/features/maintenance/pages/maintenance-page').then((m) => ({
    default: m.MaintenancePage,
  })),
)
const NotificationsPage = lazy(() =>
  import('@/features/notifications/pages/notifications-page').then((m) => ({
    default: m.NotificationsPage,
  })),
)

function withSuspense(element: ReactNode) {
  return (
    <Suspense fallback={<LoadingState rows={4} className="py-8" />}>
      {element}
    </Suspense>
  )
}

function withRole(element: ReactNode) {
  return <RoleRoute>{withSuspense(element)}</RoleRoute>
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
            {withSuspense(<MachineNewPage />)}
          </RequirePermission>
        ),
      },
      {
        path: 'machines/:id/edit',
        element: (
          <RequirePermission permission="route:machines-manage">
            {withSuspense(<MachineEditPage />)}
          </RequirePermission>
        ),
      },
      {
        path: 'machines/:id/clean',
        element: (
          <RequirePermission permission="action:submit-cleaning">
            {withSuspense(<MachineCleaningPage />)}
          </RequirePermission>
        ),
      },
      {
        path: 'machines/:id/report-issue',
        element: (
          <RequirePermission permission="action:report-issues">
            {withSuspense(<ReportIssuePage />)}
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
            {withSuspense(<CleaningSchedulesPage />)}
          </RequirePermission>
        ),
      },
      { path: 'locations', element: withRole(<LocationsPage />) },
      { path: 'profile', element: withRole(<ProfilePage />) },
      { path: 'profile/edit', element: withRole(<ProfileEditPage />) },
      { path: 'settings', element: withRole(<SettingsPage />) },
      {
        path: 'settings/notifications',
        element: withRole(<NotificationPreferencesPage />),
      },
      {
        path: 'settings/application',
        element: (
          <RequirePermission permission="action:manage-users">
            {withSuspense(<ApplicationSettingsPage />)}
          </RequirePermission>
        ),
      },
      {
        path: 'settings/users',
        element: (
          <RequirePermission permission="action:manage-users">
            {withSuspense(<UsersSettingsPage />)}
          </RequirePermission>
        ),
      },
      {
        path: 'settings/models',
        element: (
          <RequirePermission permission="action:manage-users">
            {withSuspense(<MachineModelsSettingsPage />)}
          </RequirePermission>
        ),
      },
      {
        path: 'settings/checklists',
        element: (
          <RequirePermission permission="action:manage-users">
            {withSuspense(<ChecklistsSettingsPage />)}
          </RequirePermission>
        ),
      },
      {
        path: 'settings/audit',
        element: (
          <RequirePermission permission="action:view-audit">
            {withSuspense(<AuditLogPage />)}
          </RequirePermission>
        ),
      },
      {
        path: 'reports',
        element: (
          <RequirePermission permission="route:reports">
            {withSuspense(<ReportsPage />)}
          </RequirePermission>
        ),
      },
      { path: '*', element: <Navigate to="/dashboard" replace /> },
    ],
  },
])