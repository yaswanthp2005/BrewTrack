import type { LocationsListFilters } from '@/features/locations/api/locations-api'

export const locationKeys = {
  all: ['locations'] as const,
  lists: () => [...locationKeys.all, 'list'] as const,
  list: (filters: LocationsListFilters) =>
    [...locationKeys.lists(), filters] as const,
  active: () => [...locationKeys.all, 'active'] as const,
}