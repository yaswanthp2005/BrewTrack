import { FormSelectField, FormTextField } from '@/components/common/form-field'
import type { ReportFilters } from '@/features/reports/api/reports-api'

type ReportFiltersPanelProps = {
  filters: ReportFilters
  onChange: (patch: Partial<ReportFilters>) => void
  locationOptions: { value: string; label: string }[]
  machineOptions: { value: string; label: string }[]
  statusOptions: { value: string; label: string }[]
  showStatus?: boolean
}

export function ReportFiltersPanel({
  filters,
  onChange,
  locationOptions,
  machineOptions,
  statusOptions,
  showStatus = true,
}: ReportFiltersPanelProps) {
  return (
    <section className="border-border bg-card grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
      <FormTextField
        id="report-from"
        label="From date"
        type="date"
        value={filters.dateFrom?.slice(0, 10) ?? ''}
        onChange={(e) =>
          onChange({
            dateFrom: e.target.value ? `${e.target.value}T00:00:00.000Z` : null,
          })
        }
      />
      <FormTextField
        id="report-to"
        label="To date"
        type="date"
        value={filters.dateTo?.slice(0, 10) ?? ''}
        onChange={(e) =>
          onChange({
            dateTo: e.target.value ? `${e.target.value}T23:59:59.999Z` : null,
          })
        }
      />
      <FormSelectField
        id="report-location"
        label="Location"
        value={filters.locationId}
        onChange={(e) => onChange({ locationId: e.target.value })}
        options={locationOptions}
      />
      <FormSelectField
        id="report-machine"
        label="Machine"
        value={filters.machineId}
        onChange={(e) => onChange({ machineId: e.target.value })}
        options={machineOptions}
      />
      {showStatus ? (
        <FormSelectField
          id="report-status"
          label="Status"
          value={filters.status}
          onChange={(e) => onChange({ status: e.target.value })}
          options={statusOptions}
        />
      ) : null}
    </section>
  )
}