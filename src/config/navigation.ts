import type { LucideIcon } from 'lucide-react'
import {
  AlertCircle,
  ClipboardList,
  Coffee,
  Home,
  MapPin,
  QrCode,
  Settings,
  User,
  Wrench,
} from 'lucide-react'

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
  mobileTab?: boolean
  emphasize?: boolean
}

export const mobileNavItems: NavItem[] = [
  { title: 'Home', href: '/dashboard', icon: Home, mobileTab: true },
  { title: 'Machines', href: '/machines', icon: Coffee, mobileTab: true },
  { title: 'Scan', href: '/scan', icon: QrCode, mobileTab: true, emphasize: true },
  { title: 'Profile', href: '/profile', icon: User, mobileTab: true },
]

export const sidebarSections: { label: string; items: NavItem[] }[] = [
  {
    label: 'Overview',
    items: [
      { title: 'Dashboard', href: '/dashboard', icon: Home },
      { title: 'Machines', href: '/machines', icon: Coffee },
      { title: 'Scan', href: '/scan', icon: QrCode, emphasize: true },
    ],
  },
  {
    label: 'Operations',
    items: [
      { title: 'Cleaning logs', href: '/cleaning-logs', icon: ClipboardList },
      { title: 'Maintenance', href: '/maintenance', icon: Wrench },
      { title: 'Issues', href: '/issues', icon: AlertCircle },
      { title: 'Locations', href: '/locations', icon: MapPin },
    ],
  },
  {
    label: 'Account',
    items: [
      { title: 'Profile', href: '/profile', icon: User },
      { title: 'Settings', href: '/settings', icon: Settings },
    ],
  },
]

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