import { useMemo, useState, type ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from 'recharts'

import { FormSelectField, FormTextField } from '@/components/common/form-field'
import { ErrorState } from '@/components/common/error-state'
import { LoadingState } from '@/components/common/loading-state'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { DashboardSection } from '@/features/dashboard/components/dashboard-section'
import { useDashboardAnalytics } from '@/features/dashboard/hooks/use-dashboard'
import type { AnalyticsFilters } from '@/features/dashboard/api/dashboard-api'
import {
  CLEANING_TYPES,
  getCleaningTypeLabel,
} from '@/features/cleaning/lib/cleaning-types'
import { useActiveLocations } from '@/features/locations/hooks/use-locations'
import { useMachinesInfinite } from '@/features/machines/hooks/use-machines'

const chartColors = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
]

function defaultDateRange() {
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - 30)
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  }
}

export function DashboardAnalyticsPanel() {
  const defaults = defaultDateRange()
  const [dateFrom, setDateFrom] = useState(defaults.from)
  const [dateTo, setDateTo] = useState(defaults.to)
  const [locationId, setLocationId] = useState<string>('all')
  const [machineId, setMachineId] = useState<string>('all')
  const [cleaningType, setCleaningType] = useState<AnalyticsFilters['cleaningType']>('all')

  const filters = useMemo(
    (): AnalyticsFilters => ({
      dateFrom,
      dateTo,
      locationId,
      machineId,
      cleaningType,
    }),
    [dateFrom, dateTo, locationId, machineId, cleaningType],
  )

  const analyticsQuery = useDashboardAnalytics(filters, true)
  const locationsQuery = useActiveLocations()
  const machinesQuery = useMachinesInfinite({
    search: '',
    locationId: 'all',
    status: 'all',
  })

  const data = analyticsQuery.data

  const availabilityPie = data
    ? [
        { name: 'Operational', value: data.machine_availability.operational },
        { name: 'Maintenance', value: data.machine_availability.under_maintenance },
        { name: 'Inactive', value: data.machine_availability.inactive },
      ].filter((d) => d.value > 0)
    : []

  return (
    <DashboardSection title="Analytics">
      <div className="border-border bg-card grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
        <FormTextField
          id="an-from"
          label="From"
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
        />
        <FormTextField
          id="an-to"
          label="To"
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
        />
        <FormSelectField
          id="an-loc"
          label="Location"
          value={locationId}
          onChange={(e) => setLocationId(e.target.value)}
          options={[
            { value: 'all', label: 'All locations' },
            ...(locationsQuery.data ?? []).map((l) => ({ value: l.id, label: l.name })),
          ]}
        />
        <FormSelectField
          id="an-machine"
          label="Machine"
          value={machineId}
          onChange={(e) => setMachineId(e.target.value)}
          options={[
            { value: 'all', label: 'All machines' },
            ...(machinesQuery.data?.pages[0]?.machines ?? []).map((m) => ({
              value: m.id,
              label: m.name,
            })),
          ]}
        />
        <FormSelectField
          id="an-ctype"
          label="Cleaning type"
          className="sm:col-span-2"
          value={cleaningType}
          onChange={(e) =>
            setCleaningType(e.target.value as AnalyticsFilters['cleaningType'])
          }
          options={[
            { value: 'all', label: 'All types' },
            ...CLEANING_TYPES.map((t) => ({
              value: t,
              label: getCleaningTypeLabel(t),
            })),
          ]}
        />
      </div>

      {analyticsQuery.isLoading ? <LoadingState rows={4} /> : null}
      {analyticsQuery.isError ? (
        <ErrorState onRetry={() => void analyticsQuery.refetch()} />
      ) : null}

      {data ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard title="Cleaning activity">
            <ChartContainer config={{ count: { label: 'Logs', color: chartColors[0] } }}>
              <LineChart data={data.cleaning_over_time}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tickFormatter={(v) => String(v).slice(5)} />
                <YAxis allowDecimals={false} width={28} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line
                  type="monotone"
                  dataKey="count"
                  name="Cleaning logs"
                  stroke={chartColors[0]}
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ChartContainer>
          </ChartCard>

          <ChartCard title="Machine availability">
            <ChartContainer config={{ value: { label: 'Machines' } }}>
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent />} />
                <Pie data={availabilityPie} dataKey="value" nameKey="name" innerRadius={48}>
                  {availabilityPie.map((_, i) => (
                    <Cell key={i} fill={chartColors[i % chartColors.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
          </ChartCard>

          <ChartCard title="Machines by location">
            <ChartContainer config={{ count: { label: 'Machines' } }}>
              <BarChart data={data.machines_by_location} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" allowDecimals={false} />
                <YAxis type="category" dataKey="location" width={88} tick={{ fontSize: 10 }} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="count" name="Machines" fill={chartColors[1]} radius={4} />
              </BarChart>
            </ChartContainer>
          </ChartCard>

          <ChartCard title="Maintenance frequency">
            <ChartContainer config={{ count: { label: 'Records' } }}>
              <BarChart data={data.maintenance_over_time}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tickFormatter={(v) => String(v).slice(5)} />
                <YAxis allowDecimals={false} width={28} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="count" name="Maintenance" fill={chartColors[2]} radius={4} />
              </BarChart>
            </ChartContainer>
          </ChartCard>

          <ChartCard title="Downtime (minutes)" className="lg:col-span-2">
            <ChartContainer config={{ minutes: { label: 'Minutes' } }}>
              <LineChart data={data.downtime_over_time}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tickFormatter={(v) => String(v).slice(5)} />
                <YAxis width={36} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line
                  type="monotone"
                  dataKey="minutes"
                  name="Downtime min"
                  stroke={chartColors[4]}
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ChartContainer>
          </ChartCard>
        </div>
      ) : null}
    </DashboardSection>
  )
}

function ChartCard({
  title,
  children,
  className,
}: {
  title: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <p className="text-muted-foreground mb-2 text-xs font-medium">{title}</p>
      <div className="border-border bg-card rounded-lg border p-2">{children}</div>
    </div>
  )
}