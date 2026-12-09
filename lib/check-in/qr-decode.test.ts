import { describe, expect, it } from 'vitest'

import { encodeQrMatrix } from '@/components/reservation/qr-code'

import { decodeQrRgba } from './qr-decode'

/**
 * Renders a boolean QR matrix (21x21) with a 4-module quiet zone into an RGBA pixel
 * buffer, matching what BookingQrCode renders to Seekers on /seeker.
 */
function renderMatrixToRgba(
  matrix: boolean[][],
  scale = 8,
  quietZone = 4,
  inverted = false,
): { data: Uint8ClampedArray; size: number } {
  const modules = matrix.length
  const totalModules = modules + quietZone * 2
  const size = totalModules * scale
  const data = new Uint8ClampedArray(size * size * 4)

  const darkVal = inverted ? 248 : 16
  const lightVal = inverted ? 16 : 255

  for (let y = 0; y < size; y++) {
    const modRow = Math.floor(y / scale) - quietZone
    for (let x = 0; x < size; x++) {
      const modCol = Math.floor(x / scale) - quietZone
      const isDark =
        modRow >= 0 &&
        modRow < modules &&
        modCol >= 0 &&
        modCol < modules &&
        Boolean(matrix[modRow]?.[modCol])
      const shade = isDark ? darkVal : lightVal
      const offset = (y * size + x) * 4
      data[offset] = shade
      data[offset + 1] = shade
      data[offset + 2] = shade
      data[offset + 3] = 255
    }
  }

  return { data, size }
}

describe('QR camera fallback decoder (STORY-10 cross-browser jsqr)', () => {
  it('decodes a standard Worq BookingQrCode matrix back into the exact 12-char booking token', () => {
    const token = 'H4ST1C0DE7AB'
    const matrix = encodeQrMatrix(token)
    const { data, size } = renderMatrixToRgba(matrix, 8, 4, false)

    expect(decodeQrRgba(data, size, size)).toBe(token)
  })

  it('decodes an inverted dark-screen QR matrix accurately', () => {
    const token = 'ABCD2345EFGH'
    const matrix = encodeQrMatrix(token)
    const { data, size } = renderMatrixToRgba(matrix, 8, 4, true)

    expect(decodeQrRgba(data, size, size)).toBe(token)
  })

  it('returns null cleanly for blank or invalid buffers', () => {
    expect(decodeQrRgba(new Uint8ClampedArray(0), 0, 0)).toBeNull()
    expect(
      decodeQrRgba(new Uint8ClampedArray(100 * 100 * 4).fill(255), 100, 100),
    ).toBeNull()
  })
})
