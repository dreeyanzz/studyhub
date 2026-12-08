'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Camera,
  CameraOff,
  CheckCircle2,
  ImageUp,
  QrCode,
  RefreshCw,
  Square,
} from 'lucide-react'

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

function CornerBrackets() {
  return (
    <>
      <span className="wq-qr-corner wq-qr-corner--tl" />
      <span className="wq-qr-corner wq-qr-corner--tr" />
      <span className="wq-qr-corner wq-qr-corner--bl" />
      <span className="wq-qr-corner wq-qr-corner--br" />
    </>
  )
}

/**
 * Deep Pine Optical QR Scanner Stage (STORY-10 design §3, §7, STORY-17, D-059, D-060).
 *
 * Uses native BarcodeDetector when available and seamlessly falls back to pure-JS `jsQR`
 * frame decoding on an offscreen canvas so Windows Chrome/Edge, iOS Safari, Firefox,
 * macOS, and Android scan Seeker QR passes effortlessly.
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
            'Camera permission was denied. Allow access in your browser bar, scan a QR screenshot, or switch to Booking Code.',
          )
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError(
            'No webcam detected on this device. Upload a QR screenshot or switch to Booking Code.',
          )
        } else {
          setCameraError(
            'Camera is unavailable or busy in another app. Upload a QR screenshot or switch to Booking Code.',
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
            'No QR code could be read from that image. Use a clearer screenshot or switch to Booking Code.',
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
      setUploadNotice('Could not read that image file. Use a PNG, JPEG, or WebP image.')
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

  const statusLabel =
    scannerState === 'active'
      ? lockedFlash
        ? 'QR LOCKED · VERIFYING'
        : isPending
          ? 'CHECKING PASS…'
          : 'CAMERA ACTIVE · SCANNING'
      : scannerState === 'starting'
        ? 'INITIALIZING OPTICS…'
        : scannerState === 'unavailable'
          ? 'CAMERA UNAVAILABLE'
          : 'SCANNER STANDBY'

  const statusDotClass =
    scannerState === 'active'
      ? 'bg-[#e7cb83] shadow-[0_0_8px_rgba(231,203,131,0.9)]'
      : scannerState === 'unavailable'
        ? 'bg-[#e57373]'
        : 'bg-[#69b58a]'

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleUploadQrImage}
        className="sr-only"
        aria-label="Upload QR code image"
      />

      <div className="wq-qr-stage">
        {/* Top Optical Status Telemetry Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-[#f8f9f3]/12 px-4 py-2.5 font-mono text-[11px] tracking-[0.12em] uppercase">
          <span className="inline-flex items-center gap-2 font-semibold text-[#f8f9f3]">
            <span
              aria-hidden="true"
              className={`size-2 shrink-0 rounded-full ${statusDotClass}`}
            />
            <span>{statusLabel}</span>
          </span>
          <span className="text-[#e7cb83]/90">
            {scannerState === 'active'
              ? facingMode === 'environment'
                ? 'Rear lens'
                : 'Front lens'
              : 'ISO QR'}
          </span>
        </div>

        {/* Main Optical Stage */}
        <div className="p-5 sm:p-6">
          {scannerState === 'active' ? (
            <div className="space-y-4">
              <div
                className="wq-op-viewfinder"
                data-locked={lockedFlash ? 'true' : undefined}
              >
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  aria-label="QR code camera viewfinder"
                  className="h-full w-full object-cover"
                />
                <div aria-hidden="true" className="wq-op-viewfinder__reticle">
                  <CornerBrackets />
                  <span className="wq-op-viewfinder__beam" />
                </div>
                <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex justify-center">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e7cb83]/35 bg-[#102b20]/90 px-3 py-1 font-mono text-[11px] font-semibold text-[#f8f9f3] backdrop-blur-xs">
                    {lockedFlash ? (
                      <>
                        <CheckCircle2
                          className="size-3.5 shrink-0 text-[#e7cb83]"
                          aria-hidden="true"
                        />
                        <span>QR detected · Verifying…</span>
                      </>
                    ) : isPending ? (
                      <span>Verifying booking…</span>
                    ) : (
                      <span>Align Seeker QR inside frame</span>
                    )}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleFacing}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] border border-[#f8f9f3]/25 bg-[#ffffff]/10 px-3.5 text-[13px] font-semibold text-[#f8f9f3] transition-colors hover:bg-[#ffffff]/18"
                >
                  <RefreshCw
                    className="size-4 shrink-0 text-[#e7cb83]"
                    aria-hidden="true"
                  />
                  <span>Switch camera</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isPending}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] border border-[#f8f9f3]/25 bg-[#ffffff]/10 px-3.5 text-[13px] font-semibold text-[#f8f9f3] transition-colors hover:bg-[#ffffff]/18 disabled:opacity-50"
                >
                  <ImageUp
                    className="size-4 shrink-0 text-[#e7cb83]"
                    aria-hidden="true"
                  />
                  <span>Scan QR image</span>
                </button>
                <button
                  type="button"
                  onClick={handleStopCamera}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] border border-[#e57373]/40 bg-[#7a1a12]/40 px-3.5 text-[13px] font-semibold text-[#fdecea] transition-colors hover:bg-[#7a1a12]/65"
                >
                  <Square className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>Stop</span>
                </button>
              </div>
            </div>
          ) : scannerState === 'unavailable' ? (
            <div className="flex flex-col items-center gap-4 py-3 text-center">
              <div className="relative flex size-24 items-center justify-center">
                <CornerBrackets />
                <CameraOff className="size-8 text-[#e7cb83]/85" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="font-heading text-[16px] font-semibold text-[#f8f9f3]">
                  Camera unavailable
                </p>
                <p className="mx-auto max-w-[38ch] text-[13px] leading-relaxed text-[#f8f9f3]/75">
                  {cameraError ??
                    'Camera unavailable. Switch to Enter Booking Code instead.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void startCamera(facingMode)}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[10px] bg-[#e7cb83] px-4 text-[14px] font-semibold text-[#102b20] transition-colors hover:bg-[#f1dc9e]"
                >
                  <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
                  <span>Retry camera</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isPending}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[10px] border border-[#f8f9f3]/25 bg-[#ffffff]/10 px-4 text-[14px] font-semibold text-[#f8f9f3] transition-colors hover:bg-[#ffffff]/18"
                >
                  <ImageUp
                    className="size-4 shrink-0 text-[#e7cb83]"
                    aria-hidden="true"
                  />
                  <span>Scan QR from image</span>
                </button>
                <button
                  type="button"
                  onClick={onUseManual}
                  className="inline-flex min-h-12 items-center justify-center rounded-[10px] px-3 text-[13px] font-semibold text-[#e7cb83] underline underline-offset-4 hover:text-[#f8f9f3]"
                >
                  Type code
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-5 py-3 text-center">
              {/* Precision Brass Standby Reticle */}
              <div className="relative flex size-28 items-center justify-center rounded-[12px] bg-[#0a1b14]/70">
                <CornerBrackets />
                <QrCode
                  className="size-11 text-[#e7cb83]"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              </div>

              <div className="space-y-1">
                <p className="font-heading text-[18px] font-semibold tracking-tight text-[#f8f9f3]">
                  Scan Seeker QR Pass
                </p>
                <p className="mx-auto max-w-[36ch] text-[13px] leading-relaxed text-[#f8f9f3]/75">
                  Auto-verifies the booking, marks the unit Occupied, and starts the
                  Seeker&apos;s stay clock immediately.
                </p>
              </div>

              <div className="flex w-full flex-col items-stretch justify-center gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  onClick={() => void startCamera(facingMode)}
                  disabled={scannerState === 'starting'}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-[#e7cb83] px-5 text-[14px] font-semibold whitespace-nowrap text-[#102b20] shadow-xs transition-colors hover:bg-[#f1dc9e] disabled:opacity-60 sm:w-auto"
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
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[10px] border border-[#f8f9f3]/25 bg-[#ffffff]/10 px-4 text-[14px] font-semibold whitespace-nowrap text-[#f8f9f3] transition-colors hover:bg-[#ffffff]/18 disabled:opacity-50 sm:w-auto"
                >
                  <ImageUp
                    className="size-4 shrink-0 text-[#e7cb83]"
                    aria-hidden="true"
                  />
                  <span>Scan QR from image</span>
                </button>
              </div>
            </div>
          )}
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
