import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { FormTextField } from '@/components/common/form-field'
import { ErrorState } from '@/components/common/error-state'
import { LoadingState } from '@/components/common/loading-state'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { fetchAppSettings, updateAppSettings } from '@/features/settings/api/settings-api'

const schema = z.object({
  organizationName: z.string().min(1, 'Organization name is required.'),
  supportEmail: z.string().email('Enter a valid email.').or(z.literal('')),
  defaultTimezone: z.string().min(1, 'Timezone is required.'),
})

type FormValues = z.infer<typeof schema>

export function ApplicationSettingsPage() {
  const queryClient = useQueryClient()
  const settingsQuery = useQuery({
    queryKey: ['app-settings'],
    queryFn: fetchAppSettings,
  })

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      organizationName: 'BrewTrack',
      supportEmail: '',
      defaultTimezone: 'UTC',
    },
  })

  useEffect(() => {
    if (settingsQuery.data) {
      form.reset({
        organizationName: settingsQuery.data.organization_name,
        supportEmail: settingsQuery.data.support_email ?? '',
        defaultTimezone: settingsQuery.data.default_timezone,
      })
    }
  }, [settingsQuery.data, form])

  const saveMutation = useMutation({
    mutationFn: (values: FormValues) =>
      updateAppSettings({
        organizationName: values.organizationName,
        supportEmail: values.supportEmail || null,
        defaultTimezone: values.defaultTimezone,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['app-settings'] })
      toast.success('Application settings saved')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  if (settingsQuery.isLoading) return <LoadingState rows={3} />
  if (settingsQuery.isError) {
    return <ErrorState onRetry={() => void settingsQuery.refetch()} />
  }

  return (
    <form
      className="space-y-6"
      onSubmit={form.handleSubmit((v) => saveMutation.mutate(v))}
    >
      <PageHeader
        title="Application settings"
        description="Organization details for your internal BrewTrack deployment."
      />
      <section className="border-border bg-card space-y-4 rounded-lg border p-4">
        <FormTextField
          id="org-name"
          label="Organization name"
          {...form.register('organizationName')}
          error={form.formState.errors.organizationName?.message}
        />
        <FormTextField
          id="support-email"
          label="Support email"
          type="email"
          {...form.register('supportEmail')}
          error={form.formState.errors.supportEmail?.message}
        />
        <FormTextField
          id="timezone"
          label="Default timezone (IANA)"
          placeholder="UTC"
          {...form.register('defaultTimezone')}
          error={form.formState.errors.defaultTimezone?.message}
        />
        <Button
          type="submit"
          disabled={saveMutation.isPending}
          className="min-h-11 w-full sm:w-auto"
        >
          {saveMutation.isPending ? 'Saving…' : 'Save settings'}
        </Button>
      </section>
    </form>
  )
}