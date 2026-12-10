'use client'

import type * as LeafletType from 'leaflet'
import { ChevronDown, Crosshair, MapPin, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

import { SpaceFormField } from './space-form-field'

export interface MapPinPickerProps {
  latitude: string
  longitude: string
  onChange: (next: { latitude: string; longitude: string }) => void
  /**
   * Optional callback fired only when the Host directly clicks, drags, or geolocates
   * a pin on the map (used by H1 reverse-geocoding so typing an address doesn't loop).
   */
  onPinPicked?: (coords: { latitude: number; longitude: number }) => void
  /** Optional custom height class for the map canvas (e.g. Studio Step 1). */
  mapHeightClassName?: string
  latitudeErrors?: string[]
  longitudeErrors?: string[]
  disabled?: boolean
}

export const DEFAULT_PICKER_CENTER: [number, number] = [10.3157, 123.8854] // Cebu City center (D-012)
export const DEFAULT_PICKER_ZOOM = 13
export const SELECTED_PIN_ZOOM = 16

/**
 * Formats a numeric coordinate to 6 decimal places (~0.11 m precision) for form state
 * and display.
 */
export function formatCoordinate(value: number): string {
  return value.toFixed(6)
}

/**
 * Parses a latitude/longitude string pair into valid map coordinates, or null if
 * either side is blank, non-numeric, or out of range.
 */
export function parseCoordinates(
  latitude: string,
  longitude: string,
): [number, number] | null {
  const latStr = latitude.trim()
  const lngStr = longitude.trim()
  if (!latStr || !lngStr) return null

  const lat = Number(latStr)
  const lng = Number(lngStr)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null

  return [lat, lng]
}

function createPickerPinIcon(L: typeof LeafletType) {
  const svg = `
    <div style="width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; cursor: grab;">
      <svg width="34" height="44" viewBox="0 0 34 44" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0px 3px 5px rgba(16,43,32,0.38));">
        <path d="M17 0C7.611 0 0 7.611 0 17C0 28.5 17 44 17 44C17 44 34 28.5 34 17C34 7.611 26.389 0 17 0Z" fill="#215c3f" stroke="#ffffff" stroke-width="2.2"/>
        <circle cx="17" cy="16" r="7.5" fill="#ffffff"/>
        <circle cx="17" cy="16" r="4.5" fill="#e7cb83"/>
      </svg>
    </div>
  `
  return L.divIcon({
    className: 'host-map-pin-picker-marker',
    html: svg,
    iconSize: [48, 48],
    iconAnchor: [24, 46],
  })
}

/**
 * Interactive Leaflet map pin picker for SpaceForm (STORY-05, STORY-08, D-012).
 *
 * Hosts click anywhere on the map or drag the pin to place their Space. A collapsed
 * manual-entry disclosure keeps keyboard-only, screen-reader, and no-JS entry
 * accessible (D-031) and stays in sync with the map.
 */
export function MapPinPicker({
  latitude,
  longitude,
  onChange,
  onPinPicked,
  mapHeightClassName,
  latitudeErrors,
  longitudeErrors,
  disabled = false,
}: MapPinPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletType.Map | null>(null)
  const leafletRef = useRef<typeof LeafletType | null>(null)
  const markerRef = useRef<LeafletType.Marker | null>(null)

  const onChangeRef = useRef(onChange)
  const onPinPickedRef = useRef(onPinPicked)
  const disabledRef = useRef(disabled)
  const lastMapPickedRef = useRef<string | null>(null)

  const [mapReady, setMapReady] = useState(false)
  const [locating, setLocating] = useState(false)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [manualOpen, setManualOpen] = useState(false)

  useEffect(() => {
    onChangeRef.current = onChange
    onPinPickedRef.current = onPinPicked
    disabledRef.current = disabled
  }, [onChange, onPinPicked, disabled])

  const parsed = parseCoordinates(latitude, longitude)
  const parsedLat = parsed ? parsed[0] : null
  const parsedLng = parsed ? parsed[1] : null
  const hasAnyValue = latitude.trim() !== '' || longitude.trim() !== ''
  const hasCoordErrors = Boolean(latitudeErrors?.[0] || longitudeErrors?.[0])

  // Initialize Leaflet map once on the client.
  useEffect(() => {
    let isMounted = true
    let resizeObserver: ResizeObserver | null = null

    async function initMap() {
      if (!containerRef.current || mapRef.current) return

      const L = await import('leaflet')
      if (!isMounted || !containerRef.current || mapRef.current) return

      leafletRef.current = L

      const initialCenter: [number, number] =
        parsedLat !== null && parsedLng !== null
          ? [parsedLat, parsedLng]
          : DEFAULT_PICKER_CENTER
      const initialZoom =
        parsedLat !== null && parsedLng !== null ? SELECTED_PIN_ZOOM : DEFAULT_PICKER_ZOOM

      const map = L.map(containerRef.current, {
        center: initialCenter,
        zoom: initialZoom,
        zoomControl: true,
        fadeAnimation: false,
      })

      const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
        maxZoom: 19,
        keepBuffer: 0,
      })
      tiles.on('tileloadstart', (ev: LeafletType.TileEvent) => {
        const img = ev.tile
        if (img instanceof HTMLImageElement) {
          img.width = 256
          img.height = 256
        }
      })
      tiles.addTo(map)

      map.on('click', (event: LeafletType.LeafletMouseEvent) => {
        if (disabledRef.current) return
        const nextLat = formatCoordinate(event.latlng.lat)
        const nextLng = formatCoordinate(event.latlng.lng)
        lastMapPickedRef.current = `${nextLat},${nextLng}`
        setGeoError(null)
        onChangeRef.current({ latitude: nextLat, longitude: nextLng })
        onPinPickedRef.current?.({
          latitude: event.latlng.lat,
          longitude: event.latlng.lng,
        })
      })

      resizeObserver = new ResizeObserver(() => map.invalidateSize())
      resizeObserver.observe(containerRef.current)

      mapRef.current = map
      setMapReady(true)
    }

    void initMap()

    return () => {
      isMounted = false
      resizeObserver?.disconnect()
      if (markerRef.current) {
        markerRef.current.remove()
        markerRef.current = null
      }
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the Leaflet marker in sync with latitude/longitude state.
  useEffect(() => {
    const map = mapRef.current
    const L = leafletRef.current
    if (!map || !L) return

    if (parsedLat === null || parsedLng === null) {
      if (markerRef.current) {
        markerRef.current.remove()
        markerRef.current = null
      }
      return
    }

    let marker = markerRef.current
    if (!marker) {
      marker = L.marker([parsedLat, parsedLng], {
        icon: createPickerPinIcon(L),
        draggable: !disabled,
        title: 'Selected Space location',
      }).addTo(map)

      marker.on('dragend', () => {
        if (disabledRef.current || !markerRef.current) return
        const pos = markerRef.current.getLatLng()
        const nextLat = formatCoordinate(pos.lat)
        const nextLng = formatCoordinate(pos.lng)
        lastMapPickedRef.current = `${nextLat},${nextLng}`
        setGeoError(null)
        onChangeRef.current({ latitude: nextLat, longitude: nextLng })
        onPinPickedRef.current?.({ latitude: pos.lat, longitude: pos.lng })
      })

      markerRef.current = marker
    } else {
      marker.setLatLng([parsedLat, parsedLng])
      if (disabled) {
        marker.dragging?.disable()
      } else {
        marker.dragging?.enable()
      }
    }

    // If the coordinates changed from manual typing (not a map click/drag), pan so the
    // Host can see where the pin landed.
    const key = `${formatCoordinate(parsedLat)},${formatCoordinate(parsedLng)}`
    if (lastMapPickedRef.current === key) {
      lastMapPickedRef.current = null
      return
    }
    if (!map.getBounds().contains([parsedLat, parsedLng])) {
      map.panTo([parsedLat, parsedLng], { animate: true })
    }
  }, [mapReady, parsedLat, parsedLng, disabled])

  function handleUseMyLocation() {
    if (disabled || locating) return
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGeoError(
        'Location services are not available in this browser. Click on the map to place a pin.',
      )
      return
    }

    setLocating(true)
    setGeoError(null)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        const nextLat = formatCoordinate(position.coords.latitude)
        const nextLng = formatCoordinate(position.coords.longitude)
        lastMapPickedRef.current = `${nextLat},${nextLng}`
        onChange({ latitude: nextLat, longitude: nextLng })
        onPinPickedRef.current?.({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        })
        mapRef.current?.setView(
          [position.coords.latitude, position.coords.longitude],
          SELECTED_PIN_ZOOM,
          { animate: true },
        )
      },
      () => {
        setLocating(false)
        setGeoError(
          "We couldn't get your location. Click on the map to drop a pin instead.",
        )
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    )
  }

  function handleClearPin() {
    if (disabled) return
    setGeoError(null)
    onChange({ latitude: '', longitude: '' })
  }

  return (
    <div className="flex min-w-0 flex-col gap-2.5 sm:gap-3.5">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <div
          role="status"
          aria-live="polite"
          data-tone={parsed ? 'verified' : 'neutral'}
          className="wq-hs-status wq-hs-status--wrap max-w-full"
        >
          <MapPin className="size-3.5 shrink-0 text-[#215c3f]" aria-hidden="true" />
          {parsed ? (
            <span className="min-w-0 font-mono wrap-anywhere tabular-nums">
              Pin placed: {formatCoordinate(parsed[0])}, {formatCoordinate(parsed[1])}
            </span>
          ) : (
            <span className="min-w-0 wrap-anywhere">
              No pin placed yet — click the map to drop one
            </span>
          )}
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
          <button
            type="button"
            disabled={disabled || locating}
            onClick={handleUseMyLocation}
            className="wq-hs-btn wq-hs-btn--outline text-[14px]"
          >
            <Crosshair className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
            <span>{locating ? 'Locating…' : 'Use my location'}</span>
          </button>
          {hasAnyValue && (
            <button
              type="button"
              disabled={disabled}
              onClick={handleClearPin}
              className="wq-hs-btn wq-hs-btn--outline text-[14px]"
            >
              <Trash2 className="size-4 shrink-0 text-[#7a1a12]" aria-hidden="true" />
              <span>Clear pin</span>
            </button>
          )}
        </div>
      </div>

      {geoError && (
        <p role="alert" className="text-[14px] font-medium text-[#7a1a12]">
          {geoError}
        </p>
      )}

      <div
        data-ui="map-pin-canvas"
        className="relative isolate z-0 w-full max-w-full overflow-hidden rounded-[14px] border border-[#173c2d]/16 bg-[#eff4e8]"
      >
        <div
          ref={containerRef}
          data-testid="map-pin-picker-container"
          className={cn(
            mapHeightClassName ?? 'h-[140px] w-full sm:h-[380px]',
            disabled && 'pointer-events-none opacity-60',
          )}
        />
      </div>

      <details
        open={manualOpen || hasCoordErrors}
        onToggle={(event) => {
          setManualOpen((event.currentTarget as HTMLDetailsElement).open)
        }}
        className="group min-w-0 rounded-[12px] border border-[#173c2d]/14 bg-[#f8f9f3] px-4 py-1"
      >
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 text-[14px] font-semibold text-[#173c2d] select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f] [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 wrap-anywhere">Enter coordinates manually</span>
          <ChevronDown
            className="size-4 shrink-0 text-[#3c4d41] transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="grid gap-4 pt-2 pb-4 sm:grid-cols-2">
          <SpaceFormField
            name="latitude"
            label="Latitude"
            hint="For example, 10.3157"
            errors={latitudeErrors}
          >
            {(control) => (
              <Input
                {...control}
                value={latitude}
                disabled={disabled}
                onChange={(event) =>
                  onChange({ latitude: event.target.value, longitude })
                }
                type="text"
                inputMode="decimal"
                className="wq-st-input shadow-none"
              />
            )}
          </SpaceFormField>
          <SpaceFormField
            name="longitude"
            label="Longitude"
            hint="For example, 123.8854"
            errors={longitudeErrors}
          >
            {(control) => (
              <Input
                {...control}
                value={longitude}
                disabled={disabled}
                onChange={(event) =>
                  onChange({ latitude, longitude: event.target.value })
                }
                type="text"
                inputMode="decimal"
                className="wq-st-input shadow-none"
              />
            )}
          </SpaceFormField>
        </div>
      </details>
    </div>
  )
}
