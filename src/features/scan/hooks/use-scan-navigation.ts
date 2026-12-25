import { useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { useResolveScanCode } from '@/features/machines/hooks/use-machines'
import { parseMachineCodeFromQrPayload } from '@/features/qr/lib/parse-qr-payload'

export function useScanNavigation() {
  const navigate = useNavigate()
  const resolveScan = useResolveScanCode()
  const resolveScanAsyncRef = useRef(resolveScan.mutateAsync)
  const busyRef = useRef(false)

  resolveScanAsyncRef.current = resolveScan.mutateAsync

  const navigateFromPayload = useCallback(
    async (rawPayload: string) => {
      if (busyRef.current) {
        return
      }

      const machineCode = parseMachineCodeFromQrPayload(rawPayload)
      if (!machineCode) {
        toast.error('Unrecognized QR code', {
          description: 'Use a BrewTrack machine label or enter the code manually.',
        })
        return
      }

      busyRef.current = true
      try {
        const result = await resolveScanAsyncRef.current(machineCode)
        if (!result.ok) {
          if (result.reason === 'inactive') {
            toast.error('Machine unavailable', {
              description: 'This machine or location is inactive.',
            })
          } else {
            toast.error('Machine not found', {
              description: 'Check the code and try again.',
            })
          }
          return
        }
        navigate(`/machines/${result.machine.id}`, {
          replace: true,
          state: { fromScan: true },
        })
      } catch {
        toast.error('Lookup failed', {
          description: 'Could not verify the machine. Check your connection.',
        })
      } finally {
        busyRef.current = false
      }
    },
    [navigate],
  )

  return {
    navigateFromPayload,
    isResolving: resolveScan.isPending,
  }
}