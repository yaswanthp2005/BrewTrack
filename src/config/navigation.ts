import type { LucideIcon } from 'lucide-react'
import {
  AlertCircle,
  ClipboardList,
  Coffee,
  FileSpreadsheet,
  Home,
  MapPin,
  QrCode,
  Bell,
  Settings,
  User,
  Wrench,
} from 'lucide-react'

import {
  hasPermission,
  type Permission,
} from '@/features/auth/lib/permissions'
import type { UserRole } from '@/features/auth/lib/roles'

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
  mobileTab?: boolean
  emphasize?: boolean
  /** Route permission required to show this item. */
  permission: Permission
}

const overviewItems: NavItem[] = [
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: Home,
    permission: 'route:dashboard',
  },
  {
    title: 'Machines',
    href: '/machines',
    icon: Coffee,
    permission: 'route:machines',
  },
  {
    title: 'Scan',
    href: '/scan',
    icon: QrCode,
    emphasize: true,
    permission: 'route:scan',
  },
]

const operationsItems: NavItem[] = [
  {
    title: 'Cleaning logs',
    href: '/cleaning-logs',
    icon: ClipboardList,
    permission: 'route:cleaning-logs',
  },
  {
    title: 'Maintenance',
    href: '/maintenance',
    icon: Wrench,
    permission: 'route:maintenance',
  },
  {
    title: 'Issues',
    href: '/issues',
    icon: AlertCircle,
    permission: 'route:issues',
  },
  {
    title: 'Locations',
    href: '/locations',
    icon: MapPin,
    permission: 'route:locations',
  },
]

const adminItems: NavItem[] = [
  {
    title: 'Reports',
    href: '/reports',
    icon: FileSpreadsheet,
    permission: 'route:reports',
  },
]

const accountItems: NavItem[] = [
  {
    title: 'Notifications',
    href: '/notifications',
    icon: Bell,
    permission: 'route:notifications',
  },
  {
    title: 'Profile',
    href: '/profile',
    icon: User,
    permission: 'route:profile',
  },
  {
    title: 'Settings',
    href: '/settings',
    icon: Settings,
    permission: 'route:settings',
  },
]

export const sidebarSections: { label: string; items: NavItem[] }[] = [
  { label: 'Overview', items: overviewItems },
  { label: 'Operations', items: operationsItems },
  { label: 'Administration', items: adminItems },
  { label: 'Account', items: accountItems },
]

function filterNavItems(items: NavItem[], role: UserRole): NavItem[] {
  return items.filter((item) => hasPermission(role, item.permission))
}

export function getSidebarSectionsForRole(role: UserRole) {
  return sidebarSections
    .map((section) => ({
      ...section,
      items: filterNavItems(section.items, role),
    }))
    .filter((section) => section.items.length > 0)
}

/** Primary mobile tabs — scan is replaced with issues when scan is not allowed. */
export function getMobileNavItemsForRole(role: UserRole): NavItem[] {
  const home: NavItem = {
    title: 'Home',
    href: '/dashboard',
    icon: Home,
    mobileTab: true,
    permission: 'route:dashboard',
  }
  const machines: NavItem = {
    title: 'Machines',
    href: '/machines',
    icon: Coffee,
    mobileTab: true,
    permission: 'route:machines',
  }
  const profile: NavItem = {
    title: 'Profile',
    href: '/profile',
    icon: User,
    mobileTab: true,
    permission: 'route:profile',
  }

  const center =
    hasPermission(role, 'route:scan')
      ? ({
          title: 'Scan',
          href: '/scan',
          icon: QrCode,
          mobileTab: true,
          emphasize: true,
          permission: 'route:scan',
        } satisfies NavItem)
      : ({
          title: 'Issues',
          href: '/issues',
          icon: AlertCircle,
          mobileTab: true,
          permission: 'route:issues',
        } satisfies NavItem)

  return [home, machines, center, profile].filter((item) =>
    hasPermission(role, item.permission),
  )
}

/** Active nav match — includes nested machine routes under Machines. */
export function isNavActive(pathname: string, href: string): boolean {
  if (href === '/dashboard') {
    return pathname === '/dashboard' || pathname === '/'
  }
  if (href === '/machines') {
    return pathname === '/machines' || pathname.startsWith('/machines/')
  }
  return pathname === href || pathname.startsWith(`${href}/`)
}