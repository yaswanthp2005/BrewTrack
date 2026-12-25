import { Camera, QrCode } from 'lucide-react'
import { toast } from 'sonner'

import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'

export function ScanPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Scan"
        description="Identify a machine to log cleaning, maintenance, or issues."
      />
      <ScanViewfinder />
      <div className="grid gap-2 sm:grid-cols-2">
        <Button
          type="button"
          className="h-11"
          onClick={() =>
            toast.message('Scanner not enabled', {
              description: 'Camera / QR integration will ship with device APIs.',
            })
          }
        >
          <Camera className="size-4" />
          Open camera
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11"
          onClick={() =>
            toast.message('Manual entry', {
              description: 'Use machine search until scanning is available.',
            })
          }
        >
          Enter code manually
        </Button>
      </div>
    </div>
  )
}

function ScanViewfinder() {
  return (
    <div
      className="border-primary/25 bg-muted/40 relative mx-auto flex aspect-square w-full max-w-xs flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed"
      aria-hidden
    >
      <div className="bg-primary text-primary-foreground flex size-16 items-center justify-center rounded-full">
        <QrCode className="size-8" />
      </div>
      <p className="text-muted-foreground px-6 text-center text-sm">
        Center the QR code on the machine to continue
      </p>
    </div>
  )
}