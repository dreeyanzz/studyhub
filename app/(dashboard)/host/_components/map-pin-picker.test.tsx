import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { formatCoordinate, MapPinPicker, parseCoordinates } from './map-pin-picker'

describe('MapPinPicker helpers', () => {
  it('formats coordinates to 6 decimal places', () => {
    expect(formatCoordinate(10.3157)).toBe('10.315700')
    expect(formatCoordinate(123.8854321)).toBe('123.885432')
    expect(formatCoordinate(-12.5)).toBe('-12.500000')
  })

  it('parses valid coordinate pairs and rejects blank, non-numeric, or out-of-range values', () => {
    expect(parseCoordinates('10.3157', '123.8854')).toEqual([10.3157, 123.8854])
    expect(parseCoordinates('  -90 ', ' 180 ')).toEqual([-90, 180])

    expect(parseCoordinates('', '')).toBeNull()
    expect(parseCoordinates('10.3157', '')).toBeNull()
    expect(parseCoordinates('', '123.8854')).toBeNull()
    expect(parseCoordinates('abc', '123.8854')).toBeNull()
    expect(parseCoordinates('91', '123.8854')).toBeNull()
    expect(parseCoordinates('10.3157', '-181')).toBeNull()
  })
})

describe('MapPinPicker component', () => {
  const onChange = vi.fn()

  it('renders an empty map picker with Use my location and collapsed manual inputs', () => {
    const html = renderToStaticMarkup(
      <MapPinPicker latitude="" longitude="" onChange={onChange} />,
    )

    expect(html).toContain('data-testid="map-pin-picker-container"')
    expect(html).toContain('No pin placed yet')
    expect(html).toContain('Use my location')
    expect(html).not.toContain('Clear pin')
    expect(html).toContain('Enter coordinates manually')
    expect(html).not.toMatch(/<details[^>]*open/)
    expect(html).toContain('name="latitude"')
    expect(html).toContain('name="longitude"')
  })

  it('shows the formatted pin readout and Clear pin button when coordinates are set', () => {
    const html = renderToStaticMarkup(
      <MapPinPicker latitude="10.3157" longitude="123.8854" onChange={onChange} />,
    )

    expect(html).toContain('Pin placed: 10.315700, 123.885400')
    expect(html).toContain('Clear pin')
  })

  it('auto-opens the manual coordinates disclosure when there is a coordinate error', () => {
    const html = renderToStaticMarkup(
      <MapPinPicker
        latitude="95"
        longitude=""
        onChange={onChange}
        latitudeErrors={['Latitude must be between -90 and 90']}
      />,
    )

    expect(html).toMatch(/<details[^>]*open=""/)
    expect(html).toContain('Latitude must be between -90 and 90')
  })
})
