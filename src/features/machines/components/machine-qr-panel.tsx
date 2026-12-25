import { Download, Printer, QrCode, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { Button } from '@/components/ui/button'
import { useRegenerateMachineCodeMutation } from '@/features/machines/hooks/use-machines'
import type { MachineWithRelations } from '@/features/machines/types'
import { buildMachineScanUrl } from '@/lib/app-url'
import { createQrPngDataUrl, downloadQrPng, printQrLabel } from '@/features/qr/lib/qr-image'

type MachineQrPanelProps = {
  machine: MachineWithRelations
}

export function MachineQrPanel({ machine }: MachineQrPanelProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [loadingPreview, setLoadingPreview] = useState(true)
  const [regenerateOpen, setRegenerateOpen] = useState(false)
  const regenerate = useRegenerateMachineCodeMutation(machine.id)

  const scanUrl = buildMachineScanUrl(machine.machine_code)

  useEffect(() => {
    let cancelled = false
    setLoadingPreview(true)
    void createQrPngDataUrl(scanUrl).then((url) => {
      if (!cancelled) {
        setPreviewUrl(url)
        setLoadingPreview(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [scanUrl])

  async function handleDownload() {
    try {
      await downloadQrPng(scanUrl, `${machine.machine_code}-qr.png`)
      toast.success('QR downloaded')
    } catch {
      toast.error('Unable to download the QR image.')
    }
  }

  async function handlePrint() {
    try {
      await printQrLabel({
        machineName: machine.name,
        machineCode: machine.machine_code,
        payloadUrl: scanUrl,
      })
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Unable to open the print dialog.',
      )
    }
  }

  async function handleRegenerate() {
    try {
      const updated = await regenerate.mutateAsync()
      toast.success('QR regenerated', {
        description: `New code: ${updated.machine_code}. Reprint labels for this machine.`,
      })
      setRegenerateOpen(false)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Unable to regenerate the code.',
      )
    }
  }

  return (
    <section className="border-border bg-card space-y-3 rounded-lg border p-4">
      <QrPanelHeader />
      <p className="text-muted-foreground text-xs break-all">{scanUrl}</p>
      <p className="text-muted-foreground text-xs">
        The QR code links to this machine using its code only — no sensitive data
        is embedded.
      </p>
      <QrPreview loading={loadingPreview} previewUrl={previewUrl} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => void handleDownload()}>
          <Download className="size-4" />
          Download PNG
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => void handlePrint()}>
          <Printer className="size-4" />
          Print label
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => setRegenerateOpen(true)}
          disabled={regenerate.isPending}
        >
          <RefreshCw className="size-4" />
          Regenerate QR
        </Button>
      </div>
      <ConfirmDialog
        open={regenerateOpen}
        onOpenChange={setRegenerateOpen}
        title="Regenerate QR code?"
        description="This assigns a new machine code. Existing printed labels will stop working until you replace them."
        confirmLabel="Regenerate"
        variant="destructive"
        onConfirm={() => void handleRegenerate()}
      />
    </section>
  )
}

function QrPanelHeader() {
  return (
    <div className="flex items-center gap-2">
      <QrCode className="text-muted-foreground size-4" aria-hidden />
      <h2 className="text-sm font-semibold tracking-tight">Machine QR code</h2>
    </div>
  )
}

function QrPreview({
  loading,
  previewUrl,
}: {
  loading: boolean
  previewUrl: string | null
}) {
  return (
    <div className="bg-muted/30 flex justify-center rounded-lg p-4">
      {loading ? (
        <div className="text-muted-foreground flex size-48 items-center justify-center text-sm">
          Generating…
        </div>
      ) : previewUrl ? (
        <img
          src={previewUrl}
          alt="Machine QR code preview"
          className="size-48 rounded-md bg-white p-2"
          width={192}
          height={192}
        />
      ) : (
        <div className="text-muted-foreground text-sm">Preview unavailable</div>
      )}
    </div>
  )
}