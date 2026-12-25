import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  createLocation,
  deactivateLocation,
  fetchActiveLocations,
  fetchLocations,
  updateLocation,
  type LocationsListFilters,
} from '@/features/locations/api/locations-api'
import type { LocationFormValues } from '@/features/locations/lib/location-schemas'
import { locationKeys } from '@/features/locations/hooks/query-keys'
import { machineKeys } from '@/features/machines/hooks/query-keys'

export function useActiveLocations() {
  return useQuery({
    queryKey: locationKeys.active(),
    queryFn: fetchActiveLocations,
    staleTime: 5 * 60_000,
  })
}

export function useLocationsList(filters: LocationsListFilters) {
  return useQuery({
    queryKey: locationKeys.list(filters),
    queryFn: () => fetchLocations(filters),
  })
}

function invalidateLocations(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: locationKeys.all })
}

export function useCreateLocationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: LocationFormValues) => createLocation(values),
    onSuccess: () => invalidateLocations(queryClient),
  })
}

export function useUpdateLocationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: LocationFormValues }) =>
      updateLocation(id, values),
    onSuccess: () => invalidateLocations(queryClient),
  })
}

export function useDeactivateLocationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deactivateLocation,
    onSuccess: () => {
      invalidateLocations(queryClient)
      void queryClient.invalidateQueries({ queryKey: machineKeys.lists() })
    },
  })
}