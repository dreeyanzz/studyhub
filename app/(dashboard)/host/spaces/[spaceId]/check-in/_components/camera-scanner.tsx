'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, CheckCircle2, ImageUp, RefreshCw, Square } from 'lucide-react'

import { normalizeToken } from '@/lib/check-in/normalize'
import { decodeQrFromMediaSource } from '@/lib/check-in/qr-decode'

interface DetectedBarcode {
  rawValue?: string
}

interface BarcodeDetectorInstance {
  detect(source: HTMLVideoElement): Promise<DetectedBarcode[]>
}

interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): BarcodeDetectorInstance
}

type WindowWithBarcode = Window & {
  BarcodeDetector?: BarcodeDetectorCtor
}

type ScannerState = 'prompt' | 'starting' | 'active' | 'unavailable'
type CameraFacing = 'environment' | 'user'

const SCAN_INTERVAL_MS = 200
/** How long a code must be out of frame before the same code can submit again. */
const SAME_CODE_GAP_MS = 2500

export interface LastScan {
  value: string
  /** When the scanner last saw this code, in ms. */
  seenAt: number
}

/**
 * Whether one sighting of `candidate` submits, and what to remember after it (design §3:
 * "auto-submits on recognized QR code without double-triggering").
 */
export function nextScan(
  last: LastScan,
  candidate: string,
  now: number,
  pending: boolean,
): { submit: boolean; last: LastScan } {
  if (last.value === candidate && now - last.seenAt < SAME_CODE_GAP_MS) {
    return { submit: false, last: { value: candidate, seenAt: now } }
  }
  if (pending) return { submit: false, last }
  return { submit: true, last: { value: candidate, seenAt: now } }
}

interface CameraScannerProps {
  onDetected: (rawToken: string) => void
  isPending: boolean
  onUseManual: () => void
}

/**
 * Cross-browser QR camera viewfinder (STORY-10 design §3, §7, STORY-17, D-059, D-060).
 *
 * Uses the native Web BarcodeDetector API where available and automatically falls back to
 * pure-JS `jsQR` frame decoding on an offscreen canvas so Windows Chrome/Edge, iOS Safari,
 * Firefox, macOS, and Android all scan Seeker QR codes seamlessly. Also offers QR photo
 * upload when a front-desk computer has no webcam.
 */
export function CameraScanner({
  onDetected,
  isPending,
  onUseManual,
}: CameraScannerProps) {
  const [scannerState, setScannerState] = useState<ScannerState>('prompt')
  const [facingMode, setFacingMode] = useState<CameraFacing>('environment')
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [uploadNotice, setUploadNotice] = useState<string | null>(null)
  const [lockedFlash, setLockedFlash] = useState(false)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const isPendingRef = useRef(isPending)
  const onDetectedRef = useRef(onDetected)
  const lastScanRef = useRef<LastScan>({ value: '', seenAt: 0 })
  const lockTimerRef = useRef<number | null>(null)

  useEffect(() => {
    isPendingRef.current = isPending
  }, [isPending])

  useEffect(() => {
    onDetectedRef.current = onDetected
  }, [onDetected])

  const triggerLockFlash = useCallback(() => {
    setLockedFlash(true)
    if (lockTimerRef.current) {
      window.clearTimeout(lockTimerRef.current)
    }
    lockTimerRef.current = window.setTimeout(() => {
      setLockedFlash(false)
    }, 900)
  }, [])

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  const startCamera = useCallback(
    async (preferredFacing: CameraFacing) => {
      setCameraError(null)
      setUploadNotice(null)
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError('No camera interface detected in this browser.')
        setScannerState('unavailable')
        return
      }
      stopTracks()
      setScannerState('starting')
      try {
        let stream: MediaStream
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: preferredFacing } },
            audio: false,
          })
        } catch {
          // Fallback to any available webcam when exact facingMode is unsupported on desktop
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          })
        }
        streamRef.current = stream
        setScannerState('active')
      } catch (err) {
        stopTracks()
        const name = err instanceof Error ? err.name : ''
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraError(
            'Camera permission was denied. Allow camera access in your browser bar, upload a QR image, or enter the code manually.',
          )
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError(
            'No webcam was found on this device. Upload a QR screenshot or type the 12-character code below.',
          )
        } else {
          setCameraError(
            'Camera is currently unavailable or in use by another app. Upload a QR screenshot or enter the code manually.',
          )
        }
        setScannerState('unavailable')
      }
    },
    [stopTracks],
  )

  const handleToggleFacing = () => {
    const nextFacing: CameraFacing = facingMode === 'environment' ? 'user' : 'environment'
    setFacingMode(nextFacing)
    if (scannerState === 'active') {
      void startCamera(nextFacing)
    }
  }

  const handleStopCamera = () => {
    stopTracks()
    setScannerState('prompt')
    setLockedFlash(false)
  }

  const handleUploadQrImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setUploadNotice(null)
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      try {
        const canvas = canvasRef.current ?? document.createElement('canvas')
        canvasRef.current = canvas
        const decoded = decodeQrFromMediaSource(img, canvas, 960)
        if (!decoded) {
          setUploadNotice(
            'No QR code could be read from that image. Try a clearer screenshot or type the 12-character code below.',
          )
          return
        }
        triggerLockFlash()
        onDetectedRef.current(decoded)
      } finally {
        URL.revokeObjectURL(url)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      setUploadNotice(
        'Could not read that image file. Use a PNG, JPEG, or WebP screenshot.',
      )
    }
    img.src = url
  }

  useEffect(() => {
    if (scannerState !== 'active') return

    const video = videoRef.current
    const stream = streamRef.current
    if (video && stream && video.srcObject !== stream) {
      video.srcObject = stream
      void video.play().catch(() => {
        // Autoplay promise rejections on muted inline video are safe to ignore.
      })
    }

    const BarcodeDetectorApi = (window as WindowWithBarcode).BarcodeDetector
    const nativeDetector = BarcodeDetectorApi
      ? new BarcodeDetectorApi({ formats: ['qr_code'] })
      : null
    const offscreenCanvas = canvasRef.current ?? document.createElement('canvas')
    canvasRef.current = offscreenCanvas

    let cancelled = false
    let detecting = false

    const handleCandidate = (rawValue: string) => {
      const trimmed = rawValue.trim()
      if (!trimmed) return
      const normalized = normalizeToken(trimmed)
      const candidate = normalized.length > 0 ? normalized : trimmed

      const scan = nextScan(
        lastScanRef.current,
        candidate,
        Date.now(),
        isPendingRef.current,
      )
      lastScanRef.current = scan.last
      if (scan.submit) {
        triggerLockFlash()
        onDetectedRef.current(candidate)
      }
    }

    const timer = window.setInterval(() => {
      if (cancelled || detecting || !video || video.readyState < 2) {
        return
      }
      detecting = true

      const detectPromise = nativeDetector
        ? nativeDetector
            .detect(video)
            .then((codes) => {
              const nativeRaw = codes.find(
                (c) => typeof c.rawValue === 'string' && c.rawValue.trim(),
              )?.rawValue
              if (nativeRaw) return nativeRaw
              // Fall back to jsQR if native detector misses a frame
              return decodeQrFromMediaSource(video, offscreenCanvas)
            })
            .catch(() => decodeQrFromMediaSource(video, offscreenCanvas))
        : Promise.resolve(decodeQrFromMediaSource(video, offscreenCanvas))

      void detectPromise
        .then((decoded) => {
          if (cancelled || !decoded) return
          handleCandidate(decoded)
        })
        .catch(() => {
          // Ignore transient frame decode errors while camera focuses.
        })
        .finally(() => {
          detecting = false
        })
    }, SCAN_INTERVAL_MS)

    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [scannerState, triggerLockFlash])

  useEffect(() => {
    return () => {
      stopTracks()
      if (lockTimerRef.current) {
        window.clearTimeout(lockTimerRef.current)
      }
    }
  }, [stopTracks])

  const hiddenUploadInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept="image/png,image/jpeg,image/webp"
      onChange={handleUploadQrImage}
      className="sr-only"
      aria-label="Upload QR code image"
    />
  )

  if (scannerState === 'unavailable') {
    return (
      <div className="space-y-3">
        {hiddenUploadInput}
        <div className="flex flex-col items-center justify-center gap-3 rounded-[16px] border border-dashed border-[#173c2d]/24 bg-[#f8f9f3] p-6 text-center">
          <span className="inline-flex size-11 items-center justify-center rounded-[12px] border border-[#173c2d]/15 bg-[#ffffff] text-[#3c4d41]">
            <CameraOff className="size-5" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="text-[15px] font-semibold text-[#173c2d]">Camera unavailable</p>
            <p className="mx-auto max-w-[40ch] text-[13px] leading-relaxed text-[#3c4d41]">
              {cameraError ?? 'Camera unavailable. Use manual code entry below.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => void startCamera(facingMode)}
              className="wq-hs-btn wq-hs-btn--primary"
            >
              <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
              <span>Retry camera</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isPending}
              className="wq-hs-btn wq-hs-btn--outline"
            >
              <ImageUp className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
              <span>Scan QR image</span>
            </button>
            <button
              type="button"
              onClick={onUseManual}
              className="wq-hs-btn wq-hs-btn--outline"
            >
              Use Manual Entry
            </button>
          </div>
        </div>
        {uploadNotice ? (
          <p
            role="alert"
            className="rounded-[12px] border border-[#ad2929]/35 bg-[#fdf3f2] px-3.5 py-2.5 text-[13px] font-medium text-[#7a1a12]"
          >
            {uploadNotice}
          </p>
        ) : null}
      </div>
    )
  }

  if (scannerState === 'prompt' || scannerState === 'starting') {
    return (
      <div className="space-y-3">
        {hiddenUploadInput}
        <div className="flex flex-col items-center justify-center gap-4 rounded-[16px] border border-[#215c3f]/25 bg-gradient-to-b from-[#eff4e8]/80 to-[#f8f9f3] p-6 text-center">
          <span className="inline-flex size-12 items-center justify-center rounded-[14px] border border-[#215c3f]/25 bg-[#102b20] text-[#e7cb83] shadow-xs">
            <Camera className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="font-heading text-[16px] font-semibold text-[#173c2d]">
              Instant QR Camera Check-In
            </p>
            <p className="mx-auto max-w-[38ch] text-[14px] leading-relaxed text-[#3c4d41]">
              Point your webcam or phone camera at the Seeker&apos;s QR code. Recognized
              passes verify automatically and start their stay timer right away.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => void startCamera(facingMode)}
              disabled={scannerState === 'starting'}
              className="wq-hs-btn wq-hs-btn--primary"
            >
              <Camera className="size-4 shrink-0" aria-hidden="true" />
              <span>
                {scannerState === 'starting'
                  ? 'Starting camera…'
                  : 'Start Camera Scanner'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isPending}
              className="wq-hs-btn wq-hs-btn--outline"
            >
              <ImageUp className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
              <span>Scan QR from image</span>
            </button>
          </div>
        </div>
        {uploadNotice ? (
          <p
            role="alert"
            className="rounded-[12px] border border-[#ad2929]/35 bg-[#fdf3f2] px-3.5 py-2.5 text-[13px] font-medium text-[#7a1a12]"
          >
            {uploadNotice}
          </p>
        ) : null}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {hiddenUploadInput}
      <div className="wq-op-viewfinder" data-locked={lockedFlash ? 'true' : undefined}>
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          aria-label="QR code camera viewfinder"
          className="h-full w-full object-cover"
        />
        <div aria-hidden="true" className="wq-op-viewfinder__reticle">
          <span className="wq-op-viewfinder__beam" />
        </div>
        <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex justify-center">
          <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#f8f9f3]/25 bg-[#102b20]/90 px-3 py-1.5 font-mono text-[12px] font-medium text-[#f8f9f3] shadow-xs">
            {lockedFlash ? (
              <>
                <CheckCircle2
                  className="size-3.5 shrink-0 text-[#e7cb83]"
                  aria-hidden="true"
                />
                <span>QR detected · Verifying…</span>
              </>
            ) : isPending ? (
              <span>Checking booking token…</span>
            ) : (
              <span>Ready to scan QR</span>
            )}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={handleToggleFacing}
          className="wq-hs-btn wq-hs-btn--outline min-h-11 px-3.5 text-[13px]"
        >
          <RefreshCw className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
          <span>Switch camera</span>
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isPending}
          className="wq-hs-btn wq-hs-btn--outline min-h-11 px-3.5 text-[13px]"
        >
          <ImageUp className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
          <span>Upload QR image</span>
        </button>
        <button
          type="button"
          onClick={handleStopCamera}
          className="wq-hs-btn wq-hs-btn--outline min-h-11 px-3.5 text-[13px]"
        >
          <Square className="size-3.5 shrink-0 text-[#7a1a12]" aria-hidden="true" />
          <span>Stop camera</span>
        </button>
      </div>

      <p className="text-center text-[13px] text-[#3c4d41]">
        {isPending
          ? 'Verifying booking code with Space records…'
          : 'Center the Seeker’s QR code inside the frame — check-in approves automatically.'}
      </p>

      {uploadNotice ? (
        <p
          role="alert"
          className="rounded-[12px] border border-[#ad2929]/35 bg-[#fdf3f2] px-3.5 py-2.5 text-[13px] font-medium text-[#7a1a12]"
        >
          {uploadNotice}
        </p>
      ) : null}
    </div>
  )
}
