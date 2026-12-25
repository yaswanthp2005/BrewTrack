import type { ReactNode } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { FormSelectField, FormTextField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  useAdminChecklists,
  useDeleteChecklistMutation,
  useUpsertChecklistMutation,
} from '@/features/cleaning/hooks/use-cleaning'
import {
  CLEANING_TYPES,
  getCleaningTypeLabel,
  type CleaningType,
} from '@/features/cleaning/lib/cleaning-types'

export function CleaningChecklistsAdmin() {
  const listQuery = useAdminChecklists()
  const upsert = useUpsertChecklistMutation()
  const remove = useDeleteChecklistMutation()
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const [cleaningType, setCleaningType] = useState<CleaningType>('routine')
  const [taskName, setTaskName] = useState('')
  const [isRequired, setIsRequired] = useState(true)

  async function addItem() {
    if (!taskName.trim()) {
      toast.error('Enter a task name.')
      return
    }
    try {
      const existing = (listQuery.data ?? []).filter(
        (i) => i.cleaning_type === cleaningType && !i.machine_model_id,
      )
      await upsert.mutateAsync({
        id: null,
        input: {
          cleaningType,
          taskName,
          displayOrder: existing.length,
          isRequired,
          machineModelId: null,
        },
      })
      setTaskName('')
      toast.success('Checklist item added')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to add item.')
    }
  }

  return (
    <section className="space-y-4 pt-4">
      <Separator />
      <h2 className="text-sm font-semibold tracking-tight">Checklist configuration</h2>
      <p className="text-muted-foreground text-xs">
        Global checklist items by cleaning type (administrators). Model-specific items
        can be added in Supabase or a future release.
      </p>

      <div className="border-border bg-card space-y-3 rounded-lg border p-4">
        <FormSelectField
          id="admin-cleaning-type"
          label="Cleaning type"
          options={CLEANING_TYPES.map((value) => ({
            value,
            label: getCleaningTypeLabel(value),
          }))}
          value={cleaningType}
          onChange={(e) => setCleaningType(e.target.value as CleaningType)}
        />
        <FormTextField
          id="admin-task-name"
          label="Task name"
          value={taskName}
          onChange={(e) => setTaskName(e.target.value)}
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isRequired}
            onChange={(e) => setIsRequired(e.target.checked)}
          />
          Required before submission
        </label>
        <Button type="button" size="sm" onClick={() => void addItem()} disabled={upsert.isPending}>
          <Plus className="size-4" />
          Add item
        </Button>
      </div>

      {listQuery.isLoading ? (
        <p className="text-muted-foreground text-sm">Loading checklists…</p>
      ) : (
        <ul className="divide-border border-border bg-card divide-y rounded-lg border text-sm">
          {(listQuery.data ?? []).map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 px-3 py-2.5"
            >
              <ChecklistRow>
                <span className="font-medium">{item.task_name}</span>
                <span className="text-muted-foreground block text-xs">
                  {getCleaningTypeLabel(item.cleaning_type)}
                  {item.is_required ? ' · Required' : ' · Optional'}
                  {item.machine_model_id ? ' · Model-specific' : ' · Global'}
                </span>
              </ChecklistRow>
              {!item.machine_model_id ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Delete checklist item"
                  onClick={() => setDeleteId(item.id)}
                >
                  <Trash2 className="size-4" />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete checklist item?"
        description="This removes the item from future cleaning forms. Past logs are unchanged."
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={async () => {
          if (!deleteId) return
          try {
            await remove.mutateAsync(deleteId)
            toast.success('Item deleted')
            setDeleteId(null)
          } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Unable to delete.')
          }
        }}
      />
    </section>
  )
}

function ChecklistRow({ children }: { children: ReactNode }) {
  return <div className="min-w-0 flex-1">{children}</div>
}