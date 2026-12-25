import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { LoadingState } from '@/components/common/loading-state'
import { Button } from '@/components/ui/button'
import { resolveMachineFromScanCode } from '@/features/machines/api/machines-api'
import { isValidMachineCode, normalizeMachineCodeInput } from '@/features/qr/lib/machine-code-pattern'
/** Deep link target for QR URLs: `/scan/{machine_code}` */
export function ScanResolvePage() {
  const navigate = useNavigate()
  const { machineCode: rawCode } = useParams<{ machineCode: string }>()
  const attemptedRef = useRef(false)
  const [failure, setFailure] = useState<'not_found' | 'inactive' | 'error' | null>(
    null,
  )

  const code = rawCode ? normalizeMachineCodeInput(decodeURIComponent(rawCode)) : ''
  const valid = isValidMachineCode(code)

  useEffect(() => {
    if (!valid || attemptedRef.current) {
      return
    }
    attemptedRef.current = true

    void (async () => {
      try {
        const result = await resolveMachineFromScanCode(code)
        if (result.ok) {
          navigate(`/machines/${result.machine.id}`, {
            replace: true,
            state: { fromScan: true },
          })
          return
        }
        setFailure(result.reason)
      } catch {
        setFailure('error')
      }
    })()
  }, [code, navigate, valid])

  if (!valid) {
    return (
      <EmptyState
        title="Invalid scan link"
        description="This QR link does not contain a valid machine code."
        action={
          <Button asChild>
            <Link to="/scan">Open scanner</Link>
          </Button>
        }
      />
    )
  }

  if (failure) {
    const description =
      failure === 'inactive'
        ? 'This machine or its location is inactive.'
        : failure === 'not_found'
          ? 'No machine matches this code.'
          : 'Could not verify the machine. Try again.'
    return (
      <EmptyState
        title="Unable to open machine"
        description={description}
        action={
          <Button asChild>
            <Link to="/scan">Open scanner</Link>
          </Button>
        }
      />
    )
  }

  return (
    <div className="space-y-3 py-8">
      <LoadingState rows={1} />
      <p className="text-muted-foreground text-center text-sm">Opening machine…</p>
      <div className="flex justify-center">
        <Button variant="link" size="sm" asChild>
          <Link to="/scan">Back to scanner</Link>
        </Button>
      </div>
    </div>
  )
}