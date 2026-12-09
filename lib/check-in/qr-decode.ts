import jsQR from 'jsqr'

import { normalizeToken } from './normalize'

const DEFAULT_MAX_SCAN_DIM = 640

/**
 * Decodes a QR code from raw RGBA pixel data (from a Canvas ImageData buffer)
 * using pure-JS `jsQR` with both normal and inverted luminance checks so dark-mode
 * or low-brightness phone screens scan reliably across all browsers (Windows, iOS, Firefox).
 */
export function decodeQrRgba(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): string | null {
  if (width <= 0 || height <= 0 || data.length < width * height * 4) {
    return null
  }

  const decoded = jsQR(data, width, height, {
    inversionAttempts: 'attemptBoth',
  })

  if (!decoded || typeof decoded.data !== 'string') {
    return null
  }

  const trimmed = decoded.data.trim()
  if (!trimmed) return null

  const normalized = normalizeToken(trimmed)
  return normalized.length > 0 ? normalized : trimmed
}

/**
 * Draws a video frame or uploaded image onto an offscreen canvas (scaled to keep
 * frame decode latency under ~15ms even on 4K phone cameras) and decodes any QR payload.
 */
export function decodeQrFromMediaSource(
  source: HTMLVideoElement | HTMLImageElement,
  canvas: HTMLCanvasElement,
  maxDim = DEFAULT_MAX_SCAN_DIM,
): string | null {
  const sourceWidth =
    source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth
  const sourceHeight =
    source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight

  if (sourceWidth <= 0 || sourceHeight <= 0) {
    return null
  }

  const scale = Math.min(1, maxDim / Math.max(sourceWidth, sourceHeight))
  const width = Math.max(1, Math.round(sourceWidth * scale))
  const height = Math.max(1, Math.round(sourceHeight * scale))

  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height

  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  ctx.drawImage(source, 0, 0, width, height)
  const imageData = ctx.getImageData(0, 0, width, height)
  return decodeQrRgba(imageData.data, width, height)
}
