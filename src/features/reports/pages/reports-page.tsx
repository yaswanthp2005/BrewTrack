import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'

import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { ReportFiltersPanel } from '@/features/reports/components/report-filters'
import {
  fetchCleaningHistoryReport,
  fetchDowntimeReport,
  fetchIssuesReport,
  fetchLocationSummaryReport,
  fetchMachineInventoryReport,
  fetchMaintenanceReport,
  type ReportFilters,
} from '@/features/reports/api/reports-api'
import { fetchActiveLocations } from '@/features/locations/api/locations-api'
import { getSupabase } from '@/lib/supabase'
import { downloadCsv, rowsToCsv } from '@/lib/export/csv'
import { printReportTable } from '@/lib/export/print-pdf'
import { formatMachineDate } from '@/features/machines/lib/machine-format'
import { DB_STATUS_LABELS } from '@/features/machines/lib/machine-status'
import { ISSUE_STATUS_LABELS } from '@/features/issues/lib/issue-labels'

type ReportKind =
  | 'inventory'
  | 'cleaning'
  | 'maintenance'
  | 'issues'
  | 'locations'
  | 'downtime'

const REPORT_TABS: { id: ReportKind; label: string }[] = [
  { id: 'inventory', label: 'Machine inventory' },
  { id: 'cleaning', label: 'Cleaning history' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'issues', label: 'Issues' },
  { id: 'locations', label: 'By location' },
  { id: 'downtime', label: 'Downtime' },
]

const defaultFilters = (): ReportFilters => ({
  dateFrom: null,
  dateTo: null,
  locationId: 'all',
  machineId: 'all',
  status: 'all',
})

export function ReportsPage() {
  const [kind, setKind] = useState<ReportKind>('inventory')
  const [filters, setFilters] = useState<ReportFilters>(defaultFilters)
  const [running, setRunning] = useState(false)
  const [preview, setPreview] = useState<{
    title: string
    headers: string[]
    rows: string[][]
  } | null>(null)

  const locationsQuery = useQuery({
    queryKey: ['report-locations'],
    queryFn: fetchActiveLocations,
  })

  const machinesQuery = useQuery({
    queryKey: ['report-machines'],
    queryFn: async () => {
      const supabase = getSupabase()
      const { data, error } = await supabase
        .from('machines')
        .select('id, name, machine_code')
        .order('machine_code')
      if (error) throw error
      return data ?? []
    },
  })

  const locationOptions = useMemo(
    () => [
      { value: 'all', label: 'All locations' },
      ...(locationsQuery.data ?? []).map((l) => ({ value: l.id, label: l.name })),
    ],
    [locationsQuery.data],
  )

  const machineOptions = useMemo(
    () => [
      { value: 'all', label: 'All machines' },
      ...(machinesQuery.data ?? []).map((m) => ({
        value: m.id,
        label: `${m.name} (${m.machine_code})`,
      })),
    ],
    [machinesQuery.data],
  )

  const statusOptions = useMemo(() => {
    if (kind === 'issues') {
      return [
        { value: 'all', label: 'All statuses' },
        { value: 'open', label: ISSUE_STATUS_LABELS.open },
        { value: 'in_progress', label: ISSUE_STATUS_LABELS.in_progress },
        { value: 'resolved', label: ISSUE_STATUS_LABELS.resolved },
        { value: 'closed', label: ISSUE_STATUS_LABELS.closed },
      ]
    }
    return [
      { value: 'all', label: 'All statuses' },
      { value: 'operational', label: DB_STATUS_LABELS.operational },
      { value: 'under_maintenance', label: DB_STATUS_LABELS.under_maintenance },
      { value: 'inactive', label: DB_STATUS_LABELS.inactive },
    ]
  }, [kind])

  async function runReport() {
    setRunning(true)
    try {
      let title = ''
      let headers: string[] = []
      let rows: string[][] = []

      switch (kind) {
        case 'inventory': {
          const data = await fetchMachineInventoryReport(filters)
          title = 'Machine inventory'
          headers = [
            'Code',
            'Name',
            'Status',
            'Location',
            'Model',
            'Serial',
            'Installed',
            'Last cleaned',
            'Next cleaning',
          ]
          rows = data.map((r) => [
            r.machine_code,
            r.name,
            r.status,
            r.location_name ?? '',
            r.model_label ?? '',
            r.serial_number ?? '',
            r.installation_date ?? '',
            r.last_cleaned_at ? formatMachineDate(r.last_cleaned_at) : '',
            r.next_cleaning_at ? formatMachineDate(r.next_cleaning_at) : '',
          ])
          break
        }
        case 'cleaning': {
          const data = await fetchCleaningHistoryReport(filters)
          title = 'Cleaning history'
          headers = ['Date', 'Type', 'Machine', 'Code', 'Location', 'By', 'Notes']
          rows = data.map((r) => [
            formatMachineDate(r.cleaned_at),
            r.cleaning_type,
            r.machine_name,
            r.machine_code,
            r.location_name ?? '',
            r.performer ?? '',
            r.notes ?? '',
          ])
          break
        }
        case 'maintenance': {
          const data = await fetchMaintenanceReport(filters)
          title = 'Maintenance records'
          headers = ['Date', 'Service', 'Machine', 'Code', 'By', 'Cost', 'Details']
          rows = data.map((r) => [
            formatMachineDate(r.serviced_at),
            r.service_type,
            r.machine_name,
            r.machine_code,
            r.performer ?? '',
            r.cost != null ? String(r.cost) : '',
            r.description ?? '',
          ])
          break
        }
        case 'issues': {
          const data = await fetchIssuesReport(filters)
          title = 'Issues'
          headers = [
            'Created',
            'Title',
            'Status',
            'Priority',
            'Machine',
            'Location',
            'Reporter',
            'Assignee',
            'Resolved',
          ]
          rows = data.map((r) => [
            formatMachineDate(r.created_at),
            r.title,
            r.status,
            r.priority,
            r.machine_name,
            r.location_name ?? '',
            r.reporter ?? '',
            r.assignee ?? '',
            r.resolved_at ? formatMachineDate(r.resolved_at) : '',
          ])
          break
        }
        case 'locations': {
          const data = await fetchLocationSummaryReport(filters)
          title = 'Location summary'
          headers = [
            'Location',
            'Machines',
            'Operational',
            'Maintenance',
            'Inactive',
            'Open issues',
          ]
          rows = data.map((r) => [
            r.location_name,
            String(r.machine_count),
            String(r.operational),
            String(r.under_maintenance),
            String(r.inactive),
            String(r.open_issues),
          ])
          break
        }
        case 'downtime': {
          const data = await fetchDowntimeReport(filters)
          title = 'Downtime events'
          headers = [
            'Machine',
            'Code',
            'Started',
            'Ended',
            'Hours',
            'Reason',
          ]
          rows = data.map((r) => [
            r.machine_name,
            r.machine_code,
            formatMachineDate(r.started_at),
            r.ended_at ? formatMachineDate(r.ended_at) : 'Ongoing',
            r.duration_hours != null ? String(r.duration_hours) : '',
            r.reason ?? '',
          ])
          break
        }
      }

      setPreview({ title, headers, rows })
      toast.success(`Loaded ${rows.length} rows`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Report failed.')
      setPreview(null)
    } finally {
      setRunning(false)
    }
  }

  function exportCsv() {
    if (!preview) return
    downloadCsv(
      `brewtrack-${kind}-${new Date().toISOString().slice(0, 10)}`,
      rowsToCsv(preview.headers, preview.rows),
    )
  }

  function exportPdf() {
    if (!preview) return
    try {
      printReportTable(preview.title, preview.headers, preview.rows)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'PDF export failed.')
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports"
        description="Generate filtered exports for administrators."
        actions={
          <Button variant="outline" size="sm" className="min-h-11" asChild>
            <Link to="/settings">Settings</Link>
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {REPORT_TABS.map((tab) => (
          <Button
            key={tab.id}
            type="button"
            size="sm"
            className="min-h-11"
            variant={kind === tab.id ? 'default' : 'outline'}
            onClick={() => {
              setKind(tab.id)
              setPreview(null)
              if (tab.id === 'inventory' || tab.id === 'locations') {
                setFilters((f) => ({ ...f, dateFrom: null, dateTo: null }))
              }
            }}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <ReportFiltersPanel
        filters={filters}
        onChange={(patch) => setFilters((f) => ({ ...f, ...patch }))}
        locationOptions={locationOptions}
        machineOptions={machineOptions}
        statusOptions={statusOptions}
        showStatus={kind === 'inventory' || kind === 'issues'}
      />

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          className="min-h-11 flex-1 sm:flex-none"
          disabled={running}
          onClick={() => void runReport()}
        >
          {running ? 'Generating…' : 'Generate report'}
        </Button>
        {preview ? (
          <>
            <Button
              type="button"
              variant="secondary"
              className="min-h-11 flex-1 sm:flex-none"
              onClick={exportCsv}
            >
              Export CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 flex-1 sm:flex-none"
              onClick={exportPdf}
            >
              Export PDF
            </Button>
          </>
        ) : null}
      </div>

      {preview ? (
        <section className="border-border overflow-x-auto rounded-lg border">
          <p className="text-muted-foreground border-b px-4 py-2 text-xs">
            {preview.rows.length} rows — scroll horizontally on small screens
          </p>
          <table className="w-full min-w-[36rem] text-left text-xs">
            <thead className="bg-muted/50">
              <tr>
                {preview.headers.map((h) => (
                  <th key={h} className="px-3 py-2 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.rows.slice(0, 100).map((row, i) => (
                <tr key={i} className="border-t">
                  {row.map((cell, j) => (
                    <td key={j} className="px-3 py-2 align-top">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {preview.rows.length > 100 ? (
            <p className="text-muted-foreground px-4 py-2 text-xs">
              Showing first 100 rows. Use CSV export for the full dataset.
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}