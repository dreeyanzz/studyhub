'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, CameraOff } from 'lucide-react'

import { normalizeToken } from '@/lib/check-in/normalize'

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
 * In-portal QR camera viewfinder using the web-standard BarcodeDetector API
 * (STORY-10 design §3, §7, STORY-17, D-059, D-060).
 */
export function CameraScanner({
  onDetected,
  isPending,
  onUseManual,
}: CameraScannerProps) {
  const [scannerState, setScannerState] = useState<ScannerState>('prompt')
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const isPendingRef = useRef(isPending)
  const onDetectedRef = useRef(onDetected)
  const lastScanRef = useRef<LastScan>({ value: '', seenAt: 0 })

  useEffect(() => {
    isPendingRef.current = isPending
  }, [isPending])

  useEffect(() => {
    onDetectedRef.current = onDetected
  }, [onDetected])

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

  const startCamera = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setScannerState('unavailable')
      return
    }
    setScannerState('starting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      streamRef.current = stream
      setScannerState('active')
    } catch {
      stopTracks()
      setScannerState('unavailable')
    }
  }, [stopTracks])

  useEffect(() => {
    let cancelled = false
    async function checkCameraPermission() {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setScannerState('unavailable')
        return
      }
      if (!navigator.permissions?.query) return
      try {
        const status = await navigator.permissions.query({
          name: 'camera' as PermissionName,
        })
        if (cancelled) return
        if (status.state === 'granted') {
          void startCamera()
        } else if (status.state === 'denied') {
          setScannerState('unavailable')
        }
      } catch {
        // Permissions API for 'camera' is optional across browsers; keep prompt button.
      }
    }
    void checkCameraPermission()
    return () => {
      cancelled = true
    }
  }, [startCamera])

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
    if (!BarcodeDetectorApi) {
      return
    }
    const detector = new BarcodeDetectorApi({ formats: ['qr_code'] })
    let cancelled = false
    let detecting = false

    const timer = window.setInterval(() => {
      if (cancelled || detecting || !video || video.readyState < 2) {
        return
      }
      detecting = true
      void detector
        .detect(video)
        .then((codes) => {
          if (cancelled) return
          const rawValue = codes.find(
            (c) => typeof c.rawValue === 'string' && c.rawValue.trim(),
          )?.rawValue
          if (!rawValue) return

          const trimmed = rawValue.trim()
          const normalized = normalizeToken(trimmed)
          const candidate = normalized.length > 0 ? normalized : trimmed

          const scan = nextScan(
            lastScanRef.current,
            candidate,
            Date.now(),
            isPendingRef.current,
          )
          lastScanRef.current = scan.last
          if (scan.submit) onDetectedRef.current(candidate)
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
  }, [scannerState])

  useEffect(() => {
    return () => {
      stopTracks()
    }
  }, [stopTracks])

  if (scannerState === 'unavailable') {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-[14px] border border-dashed border-[#173c2d]/24 bg-[#f8f9f3] p-6 text-center">
        <span className="inline-flex size-11 items-center justify-center rounded-[10px] border border-[#173c2d]/15 bg-[#ffffff] text-[#3c4d41]">
          <CameraOff className="size-5" aria-hidden="true" />
        </span>
        <p className="text-[15px] font-medium text-[#173c2d]">
          Camera unavailable. Use manual code entry below.
        </p>
        <button
          type="button"
          onClick={onUseManual}
          className="wq-hs-btn wq-hs-btn--outline"
        >
          Use Manual Entry
        </button>
      </div>
    )
  }

  if (scannerState === 'prompt' || scannerState === 'starting') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-[14px] border border-dashed border-[#215c3f]/35 bg-[#f8f9f3] p-6 text-center">
        <span className="inline-flex size-12 items-center justify-center rounded-[12px] border border-[#215c3f]/25 bg-[#eff4e8] text-[#215c3f]">
          <Camera className="size-6" aria-hidden="true" />
        </span>
        <p className="max-w-[34ch] text-[15px] text-[#3c4d41]">
          Point your camera at the Seeker&apos;s QR code. Recognized tokens submit
          automatically.
        </p>
        <button
          type="button"
          onClick={() => void startCamera()}
          disabled={scannerState === 'starting'}
          className="wq-hs-btn wq-hs-btn--primary"
        >
          {scannerState === 'starting'
            ? 'Starting camera…'
            : 'Allow camera access to scan booking QR codes'}
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="wq-op-viewfinder">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          aria-label="QR code camera viewfinder"
          className="h-full w-full object-cover"
        />
        <div aria-hidden="true" className="wq-op-viewfinder__reticle" />
        <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex justify-center">
          <span className="rounded-[8px] border border-[#f8f9f3]/25 bg-[#102b20]/85 px-3 py-1 font-mono text-[13px] font-medium text-[#f8f9f3]">
            {isPending ? 'Checking booking token…' : 'Ready to scan'}
          </span>
        </div>
      </div>
      <p className="text-center text-[13px] text-[#3c4d41]">
        {isPending
          ? 'Checking booking token…'
          : 'Center the Seeker’s QR code inside the frame. It submits automatically.'}
      </p>
    </div>
  )
}
