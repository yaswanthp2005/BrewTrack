import type { MachineStatus } from '@/components/common/status-badge'

/** Prototype-only data. Replace with Supabase queries in a later milestone. */

export const sampleUser = {
  name: 'Alex Morgan',
  role: 'Facilities Lead',
  locationLabel: 'West Region',
}

export type DashboardStats = {
  totalMachines: number
  operational: number
  cleaningDue: number
  needsAttention: number
}

export const sampleDashboardStats: DashboardStats = {
  totalMachines: 24,
  operational: 19,
  cleaningDue: 3,
  needsAttention: 2,
}

export type QuickAction = {
  id: string
  label: string
  href: string
  description: string
}

export const sampleQuickActions: QuickAction[] = [
  {
    id: 'scan',
    label: 'Scan machine',
    href: '/scan',
    description: 'Log a cleaning or issue from a QR code',
  },
  {
    id: 'log-cleaning',
    label: 'Log cleaning',
    href: '/cleaning-logs',
    description: 'Record completed cleaning tasks',
  },
  {
    id: 'report-issue',
    label: 'Report issue',
    href: '/issues',
    description: 'Flag a machine that needs help',
  },
]

export type RecentMachine = {
  id: string
  name: string
  location: string
  cleanedAtLabel: string
  status: MachineStatus
}

export const sampleRecentlyCleaned: RecentMachine[] = [
  {
    id: 'm-101',
    name: 'Espresso Bar — Floor 2',
    location: 'HQ · Building A',
    cleanedAtLabel: 'Today, 8:42 AM',
    status: 'operational',
  },
  {
    id: 'm-088',
    name: 'Lobby Brew Station',
    location: 'HQ · Reception',
    cleanedAtLabel: 'Yesterday, 4:15 PM',
    status: 'operational',
  },
  {
    id: 'm-204',
    name: 'Cafeteria Unit',
    location: 'Plant · East Wing',
    cleanedAtLabel: 'Yesterday, 11:20 AM',
    status: 'operational',
  },
]

export type UpcomingTask = {
  id: string
  machineName: string
  location: string
  dueLabel: string
  priority: 'normal' | 'high'
}

export const sampleUpcomingCleaning: UpcomingTask[] = [
  {
    id: 't-1',
    machineName: 'R&D Kitchen Pod',
    location: 'HQ · Lab 3',
    dueLabel: 'Due today',
    priority: 'high',
  },
  {
    id: 't-2',
    machineName: 'Warehouse Breakroom',
    location: 'Plant · Dock 2',
    dueLabel: 'Due tomorrow',
    priority: 'normal',
  },
  {
    id: 't-3',
    machineName: 'Client Suite 12',
    location: 'Downtown Office',
    dueLabel: 'Due in 2 days',
    priority: 'normal',
  },
]