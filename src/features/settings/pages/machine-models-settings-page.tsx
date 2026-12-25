import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'

import { FormTextField } from '@/components/common/form-field'
import { ErrorState } from '@/components/common/error-state'
import { LoadingState } from '@/components/common/loading-state'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import {
  createMachineModel,
  fetchMachineModels,
  updateMachineModel,
  type MachineModel,
} from '@/features/machines/api/machine-models-api'

export function MachineModelsSettingsPage() {
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<MachineModel | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  const modelsQuery = useQuery({
    queryKey: ['machine-models-list'],
    queryFn: fetchMachineModels,
  })

  return (
    <div className="space-y-4">
      <PageHeader
        title="Machine models"
        description="Catalog of equipment brands and default cleaning intervals."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" asChild>
              <Link to="/settings">Back</Link>
            </Button>
            <Button
              size="sm"
              className="min-h-11"
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
            >
              <Plus className="size-4" />
              Add model
            </Button>
          </div>
        }
      />

      {modelsQuery.isLoading ? <LoadingState rows={3} /> : null}
      {modelsQuery.isError ? (
        <ErrorState onRetry={() => void modelsQuery.refetch()} />
      ) : null}

      <ul className="space-y-2">
        {(modelsQuery.data ?? []).map((model) => (
          <li
            key={model.id}
            className="border-border bg-card flex flex-col gap-2 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold">
                {model.brand} {model.model_name}
              </p>
              <p className="text-muted-foreground text-xs">
                Default interval: {model.default_cleaning_interval_days} days
                {model.description ? ` · ${model.description}` : ''}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="min-h-11"
              onClick={() => {
                setEditing(model)
                setFormOpen(true)
              }}
            >
              Edit
            </Button>
          </li>
        ))}
      </ul>

      {formOpen ? (
        <ModelFormDialog
          initial={editing}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false)
            void queryClient.invalidateQueries({ queryKey: ['machine-models-list'] })
          }}
        />
      ) : null}
    </div>
  )
}

function ModelFormDialog({
  initial,
  onClose,
  onSaved,
}: {
  initial: MachineModel | null
  onClose: () => void
  onSaved: () => void
}) {
  const [brand, setBrand] = useState(initial?.brand ?? '')
  const [modelName, setModelName] = useState(initial?.model_name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [intervalDays, setIntervalDays] = useState(
    String(initial?.default_cleaning_interval_days ?? 7),
  )
  const [saving, setSaving] = useState(false)

  async function save() {
    const days = Number(intervalDays)
    if (!brand.trim() || !modelName.trim() || !Number.isFinite(days) || days < 1) {
      toast.error('Enter brand, model name, and a valid interval.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        brand,
        modelName,
        description,
        defaultCleaningIntervalDays: days,
      }
      if (initial) {
        await updateMachineModel(initial.id, payload)
        toast.success('Model updated')
      } else {
        await createMachineModel(payload)
        toast.success('Model created')
      }
      onSaved()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to save model.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="model-form-title"
        className="border-border bg-background max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border p-4 shadow-lg"
      >
        <h2 id="model-form-title" className="text-lg font-semibold">
          {initial ? 'Edit model' : 'New model'}
        </h2>
        <div className="mt-4 space-y-3">
          <FormTextField
            id="model-brand"
            label="Brand"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
          />
          <FormTextField
            id="model-name"
            label="Model name"
            value={modelName}
            onChange={(e) => setModelName(e.target.value)}
          />
          <FormTextField
            id="model-desc"
            label="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <FormTextField
            id="model-interval"
            label="Default cleaning interval (days)"
            type="number"
            min={1}
            value={intervalDays}
            onChange={(e) => setIntervalDays(e.target.value)}
          />
          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            <Button type="button" className="min-h-11 flex-1" disabled={saving} onClick={() => void save()}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
            <Button type="button" variant="outline" className="min-h-11 flex-1" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}