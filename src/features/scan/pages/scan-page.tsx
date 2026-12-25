import { Flashlight, FlashlightOff, Keyboard, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FormTextField } from '@/components/common/form-field'
import { useQrScanner } from '@/features/scan/hooks/use-qr-scanner'
import { useScanNavigation } from '@/features/scan/hooks/use-scan-navigation'
import { isValidMachineCode, normalizeMachineCodeInput } from '@/features/qr/lib/machine-code-pattern'

export function ScanPage() {
  const { navigateFromPayload, isResolving } = useScanNavigation()
  const [manualOpen, setManualOpen] = useState(false)
  const [manualCode, setManualCode] = useState('')
  const [manualError, setManualError] = useState<string | null>(null)

  const onDecode = useCallback(
    (text: string) => {
      void navigateFromPayload(text)
    },
    [navigateFromPayload],
  )

  const {
    videoRef,
    phase,
    errorMessage,
    torchSupported,
    torchOn,
    startCamera,
    stopCamera,
    restart,
    toggleTorch,
  } = useQrScanner({ onDecode })

  useEffect(() => {
    void startCamera()
    return () => {
      stopCamera()
    }
  }, [startCamera, stopCamera])

  async function submitManual() {
    const code = normalizeMachineCodeInput(manualCode)
    if (!isValidMachineCode(code)) {
      setManualError('Enter a valid machine code (e.g. BT-ABC12345).')
      return
    }
    setManualError(null)
    setManualOpen(false)
    await navigateFromPayload(code)
  }

  const showOverlay = phase === 'scanning' || phase === 'requesting'

  return (
    <div className="bg-black text-white fixed inset-0 z-50 flex flex-col md:static md:z-auto md:min-h-[calc(100dvh-8rem)] md:rounded-xl md:bg-black">
      <header className="safe-top absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 py-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-white hover:bg-white/10 hover:text-white"
          asChild
        >
          <Link to="/dashboard" onClick={() => stopCamera()}>
            <X className="size-5" />
            Close
          </Link>
        </Button>
        <div className="flex gap-1">
          {torchSupported ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-white hover:bg-white/10"
              aria-label={torchOn ? 'Turn flashlight off' : 'Turn flashlight on'}
              onClick={() => void toggleTorch()}
            >
              {torchOn ? (
                <FlashlightOff className="size-5" />
              ) : (
                <Flashlight className="size-5" />
              )}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-white hover:bg-white/10"
            aria-label="Enter code manually"
            onClick={() => setManualOpen(true)}
          >
            <Keyboard className="size-5" />
          </Button>
        </div>
      </header>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden">
        <video
          ref={videoRef}
          className="absolute inset-0 size-full object-cover"
          muted
          playsInline
          autoPlay
        />
        {showOverlay ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="border-white/90 size-56 rounded-2xl border-2 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
          </div>
        ) : null}
        {phase === 'requesting' ? (
          <p className="relative z-10 text-sm text-white/90">Starting camera…</p>
        ) : null}
        {phase === 'denied' || phase === 'unavailable' || phase === 'error' ? (
          <div className="relative z-10 mx-6 max-w-sm space-y-3 rounded-lg bg-black/80 p-4 text-center text-sm">
            <p>{errorMessage}</p>
            <Button type="button" size="sm" variant="secondary" onClick={() => restart()}>
              Try again
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full border-white/30 text-white"
              onClick={() => setManualOpen(true)}
            >
              Enter code manually
            </Button>
          </div>
        ) : null}
        {isResolving ? (
          <p className="absolute bottom-28 z-10 text-sm text-white/90">Looking up machine…</p>
        ) : null}
      </div>

      <footer className="safe-bottom relative z-10 px-4 pb-6 pt-2 text-center text-sm text-white/85">
        Point your camera at the machine QR code to open its profile.
      </footer>

      <Dialog open={manualOpen} onOpenChange={setManualOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Enter machine code</DialogTitle>
            <DialogDescription>
              Type the code from the machine label if the camera is unavailable.
            </DialogDescription>
          </DialogHeader>
          <FormTextField
            id="manual-machine-code"
            label="Machine code"
            autoComplete="off"
            autoCapitalize="characters"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            error={manualError ?? undefined}
            placeholder="BT-ABC12345"
          />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setManualOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={() => void submitManual()} disabled={isResolving}>
              {isResolving ? 'Looking up…' : 'Continue'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}