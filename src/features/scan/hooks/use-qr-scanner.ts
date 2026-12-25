import { BrowserQRCodeReader } from '@zxing/browser'
import { useCallback, useEffect, useRef, useState } from 'react'

export type ScannerPhase =
  | 'idle'
  | 'requesting'
  | 'scanning'
  | 'paused'
  | 'denied'
  | 'unavailable'
  | 'error'

type UseQrScannerOptions = {
  onDecode: (text: string) => void
  /** Ignore repeated decodes of the same payload within this window (ms). */
  dedupeMs?: number
}

export function useQrScanner({
  onDecode,
  dedupeMs = 2500,
}: UseQrScannerOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const readerRef = useRef<BrowserQRCodeReader | null>(null)
  const controlsRef = useRef<import('@zxing/browser').IScannerControls | null>(null)
  const trackRef = useRef<MediaStreamTrack | null>(null)
  const lastPayloadRef = useRef<{ text: string; at: number } | null>(null)

  const [phase, setPhase] = useState<ScannerPhase>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [torchSupported, setTorchSupported] = useState(false)
  const [torchOn, setTorchOn] = useState(false)

  const stopCamera = useCallback(() => {
    controlsRef.current?.stop()
    controlsRef.current = null
    readerRef.current = null
    trackRef.current?.stop()
    trackRef.current = null
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setTorchOn(false)
    setTorchSupported(false)
  }, [])

  const startCamera = useCallback(async () => {
    if (!videoRef.current) {
      return
    }

    stopCamera()
    setErrorMessage(null)
    setPhase('requesting')

    const reader = new BrowserQRCodeReader()
    readerRef.current = reader

    try {
      const controls = await reader.decodeFromConstraints(
        {
          audio: false,
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        },
        videoRef.current,
        (result, _error, scannerControls) => {
          controlsRef.current = scannerControls
          if (!result) {
            return
          }
          const text = result.getText()
          const now = Date.now()
          const last = lastPayloadRef.current
          if (last && last.text === text && now - last.at < dedupeMs) {
            return
          }
          lastPayloadRef.current = { text, at: now }
          onDecode(text)
        },
      )

      controlsRef.current = controls
      const stream = videoRef.current.srcObject as MediaStream | null
      const track = stream?.getVideoTracks()[0]
      trackRef.current = track ?? null
      const capabilities = track?.getCapabilities?.() as MediaTrackCapabilities & {
        torch?: boolean
      }
      setTorchSupported(Boolean(capabilities?.torch || controls.switchTorch))
      setPhase('scanning')
    } catch (error) {
      stopCamera()
      const name =
        error instanceof Error ? error.name : (error as DOMException)?.name
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setPhase('denied')
        setErrorMessage(
          'Camera access was denied. Enable camera permission in your browser settings, then try again.',
        )
        return
      }
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setPhase('unavailable')
        setErrorMessage('No camera was found on this device.')
        return
      }
      setPhase('error')
      setErrorMessage('Unable to start the camera. Try again or enter the code manually.')
    }
  }, [dedupeMs, onDecode, stopCamera])

  const restart = useCallback(() => {
    lastPayloadRef.current = null
    void startCamera()
  }, [startCamera])

  const toggleTorch = useCallback(async () => {
    const next = !torchOn
    const controls = controlsRef.current
    if (controls?.switchTorch) {
      try {
        await controls.switchTorch(next)
        setTorchOn(next)
        return
      } catch {
        // fall through to track constraints
      }
    }
    const track = trackRef.current
    if (!track?.applyConstraints) {
      return
    }
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      })
      setTorchOn(next)
    } catch {
      setTorchSupported(false)
    }
  }, [torchOn])

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [stopCamera])

  return {
    videoRef,
    phase,
    errorMessage,
    torchSupported,
    torchOn,
    startCamera,
    stopCamera,
    restart,
    toggleTorch,
  }
}