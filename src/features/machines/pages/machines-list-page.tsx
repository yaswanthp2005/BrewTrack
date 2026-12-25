import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { FilterControls } from '@/components/common/filter-controls'
import { PageHeader } from '@/components/common/page-header'
import { SearchInput } from '@/components/common/search-input'
import { StatusBadge } from '@/components/common/status-badge'
import type { MachineStatus } from '@/components/common/status-badge'
import { Button } from '@/components/ui/button'
import { usePermissions } from '@/features/auth/hooks/use-permissions'
import { sampleMachines } from '@/features/machines/data/sample-machines'

type StatusFilter = 'all' | MachineStatus

const filterOptions: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'operational', label: 'Operational' },
  { value: 'cleaning_due', label: 'Cleaning due' },
  { value: 'attention', label: 'Attention' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'offline', label: 'Offline' },
]

export function MachinesListPage() {
  const { hasPermission } = usePermissions()
  const canAddMachine = hasPermission('route:machines-manage')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return sampleMachines.filter((machine) => {
      const matchesQuery =
        !q ||
        machine.name.toLowerCase().includes(q) ||
        machine.location.toLowerCase().includes(q)
      const matchesStatus = status === 'all' || machine.status === status
      return matchesQuery && matchesStatus
    })
  }, [query, status])

  return (
    <div className="space-y-4">
      <PageHeader
        title="Machines"
        description="Fleet overview across assigned locations."
        actions={
          canAddMachine ? (
            <Button size="sm" asChild>
              <Link to="/machines/new">
                <Plus className="size-4" />
                Add
              </Link>
            </Button>
          ) : undefined
        }
      />
      <div className="space-y-3">
        <SearchInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClear={() => setQuery('')}
          placeholder="Search machines or locations"
          aria-label="Search machines"
        />
        <FilterControls
          options={filterOptions}
          value={status}
          onChange={setStatus}
          ariaLabel="Filter by status"
        />
      </div>
      <ul className="divide-border border-border bg-card divide-y rounded-lg border">
        {filtered.map((machine) => (
          <li key={machine.id}>
            <Link
              to={`/machines/${machine.id}`}
              className="focus-visible:ring-ring flex min-h-11 flex-col gap-1 px-3 py-3 outline-none focus-visible:ring-2 focus-visible:ring-inset sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{machine.name}</p>
                <p className="text-muted-foreground text-xs">
                  {machine.location} · Cleaned {machine.lastCleanedLabel}
                </p>
              </div>
              <StatusBadge status={machine.status} className="w-fit" />
            </Link>
          </li>
        ))}
        {filtered.length === 0 ? (
          <li className="text-muted-foreground px-3 py-8 text-center text-sm">
            No machines match your filters.
          </li>
        ) : null}
      </ul>
    </div>
  )
}