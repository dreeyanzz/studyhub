'use client'

import type * as LeafletType from 'leaflet'
import { LocateFixed } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getManilaMinutesFromDate,
  isSpaceOpenNow,
  type VerifiedSpaceSearchResult,
} from '@/lib/data/spaces'
import type { PriceTier } from '@/lib/validation/search'

export interface UnverifiedFocusSpace {
  id: string
  name: string
  address: string
  status: 'pending' | 'rejected' | 'taken_down'
  statusLabel: string
  latitude: number | null
  longitude: number | null
}

interface DiscoveryMapProps {
  spaces: VerifiedSpaceSearchResult[]
  activeSpaceId: string | null
  hoveredSpaceId: string | null
  onSelectSpace: (id: string) => void
  onHoverSpace: (id: string | null) => void
  canInspectSeats?: boolean
  onRequireAuth?: (space: Pick<VerifiedSpaceSearchResult, 'id' | 'name'>) => void
  focusRequest?: MapFocusRequest | null
  unverifiedPin?: UnverifiedFocusSpace | null
  center?: [number, number]
  zoom?: number
  className?: string
}

export interface MapFocusRequest {
  spaceId: string
  seq: number
}

const DEFAULT_CENTER: [number, number] = [10.3157, 123.8854]
const DEFAULT_ZOOM = 13
export const CARD_FOCUS_ZOOM = 16

export type MapMove =
  { kind: 'none' } | { kind: 'pan' } | { kind: 'fly'; zoom: number; focusSeq: number }

export function planMapMove({
  activeSpaceId,
  prevActiveSpaceId,
  focusRequest,
  lastFocusSeq,
  currentZoom,
}: {
  activeSpaceId: string | null
  prevActiveSpaceId: string | null
  focusRequest: MapFocusRequest | null
  lastFocusSeq: number
  currentZoom: number
}): MapMove {
  if (!activeSpaceId) return { kind: 'none' }
  if (
    focusRequest !== null &&
    focusRequest.spaceId === activeSpaceId &&
    focusRequest.seq !== lastFocusSeq
  ) {
    return {
      kind: 'fly',
      zoom: Math.max(currentZoom, CARD_FOCUS_ZOOM),
      focusSeq: focusRequest.seq,
    }
  }
  if (prevActiveSpaceId === activeSpaceId) return { kind: 'none' }
  return { kind: 'pan' }
}

/**
 * Creates a refined Worq signature badge-pin DivIcon with a minimalist desk-lamp
 * glyph, clean hover lift, and deep-pine/lamp-brass active selection state.
 */
function createSvgPin(
  L: typeof LeafletType,
  space: Pick<
    VerifiedSpaceSearchResult,
    'price_tier' | 'available_units' | 'total_units' | 'opens_at' | 'closes_at'
  >,
  isActive: boolean,
  isHovered: boolean,
) {
  const isFull =
    typeof space.total_units === 'number' &&
    space.total_units > 0 &&
    space.available_units === 0
  const isClosed = !isSpaceOpenNow(
    space.opens_at,
    space.closes_at,
    getManilaMinutesFromDate(new Date()),
  )
  const isMuted = !isActive && !isHovered && (isFull || isClosed)

  const zIndex = isActive ? 1000 : isHovered ? 900 : isMuted ? 400 : 500
  const fill = isActive || isHovered ? '#173c2d' : isMuted ? '#6b7b70' : '#215c3f'
  const ring = isActive ? '#e7cb83' : '#f8f9f3'
  const lampFill = isActive ? '#e7cb83' : '#f8f9f3'
  const opacity = isMuted ? 0.84 : 1
  const scale = isActive ? 1.18 : isHovered ? 1.09 : 1.0
  const translateY = isActive ? -3 : isHovered ? -2 : 0
  const shadow = isActive
    ? 'drop-shadow(0 6px 10px rgba(16, 43, 32, 0.42))'
    : isHovered
      ? 'drop-shadow(0 4px 8px rgba(16, 43, 32, 0.34))'
      : 'drop-shadow(0 2px 5px rgba(16, 43, 32, 0.28))'

  const html = `
    <div style="width: 48px; height: 48px; display: flex; align-items: flex-end; justify-content: center; cursor: pointer; z-index: ${zIndex}; opacity: ${opacity}; transform: translateY(${translateY}px) scale(${scale}); transform-origin: 24px 46px; transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease;">
      <svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: ${shadow}; overflow: visible;">
        ${
          isActive
            ? '<ellipse cx="17" cy="40" rx="8" ry="2.6" fill="rgba(23, 60, 45, 0.28)" />'
            : ''
        }
        <path d="M17 2C9.268 2 3 8.268 3 16C3 25.1 14.3 36.2 16.35 38.15C16.72 38.5 17.28 38.5 17.65 38.15C19.7 36.2 31 25.1 31 16C31 8.268 24.732 2 17 2Z" fill="${fill}" stroke="${ring}" stroke-width="${isActive ? '2.4' : '2'}"/>
        <path d="M12.5 16.5H21.5L20 11.5H14L12.5 16.5Z" fill="${lampFill}"/>
        <path d="M17 16.5V21M14.5 21H19.5" stroke="${lampFill}" stroke-width="1.7" stroke-linecap="round"/>
      </svg>
    </div>
  `

  return L.divIcon({
    className: 'custom-discovery-pin',
    html,
    // a 48 x 48 px tap target around the pin (SRS §3.2.2, D-031)
    iconSize: [48, 48],
    iconAnchor: [24, 44],
    popupAnchor: [0, -38],
  })
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch] ?? ch)
}

const POPUP_PRICE_LABELS: Record<PriceTier, string> = {
  free: 'Free',
  budget: '₱ Budget',
  standard: '₱₱ Standard',
  premium: '₱₱₱ Premium',
}

/** The pin popup (D-003): the Space's name, price tier, seat availability, address and the way
 *  into its seats, its one control at the 48 px minimum (D-031). Host-written text is escaped. */
export function buildPopupHtml(
  space: Pick<VerifiedSpaceSearchResult, 'id' | 'name' | 'address'> &
    Partial<
      Pick<VerifiedSpaceSearchResult, 'price_tier' | 'available_units' | 'total_units'>
    >,
): string {
  const metaPills: string[] = []
  if (space.price_tier) {
    metaPills.push(
      `<span style="display: inline-flex; align-items: center; padding: 2px 7px; border-radius: 5px; background: #eef1e8; color: #173c2d; font-size: 13px; font-weight: 500;">${escapeHtml(POPUP_PRICE_LABELS[space.price_tier])}</span>`,
    )
  }
  if (
    typeof space.total_units === 'number' &&
    space.total_units > 0 &&
    typeof space.available_units === 'number'
  ) {
    const availText =
      space.available_units === 0
        ? 'Full'
        : `${space.available_units}/${space.total_units} open`
    const availBg = space.available_units === 0 ? '#eef1e8' : '#e3efd6'
    metaPills.push(
      `<span style="display: inline-flex; align-items: center; padding: 2px 7px; border-radius: 5px; background: ${availBg}; color: #173c2d; font-size: 13px; font-weight: 500;">${escapeHtml(availText)}</span>`,
    )
  }
  const metaRow =
    metaPills.length > 0
      ? `<div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px;">${metaPills.join('')}</div>`
      : ''

  return `
    <div style="font-family: var(--font-text, var(--font-outfit, system-ui, sans-serif)); min-width: 210px; max-width: 250px; padding: 2px;">
      <h2 style="margin: 0; font-family: var(--font-display, var(--font-outfit, system-ui, sans-serif)); font-size: 16px; font-weight: 500; color: #173c2d; line-height: 1.25; letter-spacing: -0.02em;">${escapeHtml(space.name)}</h2>
      <div style="font-size: 13px; color: #536356; margin-top: 3px; line-height: 1.35;">${escapeHtml(space.address)}</div>
      ${metaRow}
      <div style="margin-top: 10px;">
        <a href="/spaces/${encodeURIComponent(space.id)}" style="display: inline-flex; align-items: center; justify-content: center; width: 100%; min-height: 48px; text-align: center; background: #215c3f; color: #f8f9f3; padding: 7px 14px; border-radius: 8px; font-size: 13px; font-weight: 500; text-decoration: none;">Inspect seats</a>
      </div>
    </div>
  `
}

export default function DiscoveryMap({
  spaces,
  activeSpaceId,
  hoveredSpaceId,
  onSelectSpace,
  onHoverSpace,
  canInspectSeats = true,
  onRequireAuth,
  focusRequest = null,
  unverifiedPin = null,
  center = DEFAULT_CENTER,
  zoom = DEFAULT_ZOOM,
  className = 'wq-map__canvas',
}: DiscoveryMapProps) {
  const router = useRouter()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletType.Map | null>(null)
  const leafletModuleRef = useRef<typeof LeafletType | null>(null)
  const markersRef = useRef<Map<string, LeafletType.Marker>>(new Map())
  const prevActiveSpaceIdRef = useRef<string | null>(null)
  const lastFocusSeqRef = useRef(0)
  const prevViewRef = useRef<{ lat: number; lng: number; zoom: number }>({
    lat: center[0],
    lng: center[1],
    zoom,
  })
  const [mapReady, setMapReady] = useState(false)

  useEffect(() => {
    let isMounted = true
    let resizeObserver: ResizeObserver | null = null

    async function initMap() {
      if (!containerRef.current || mapRef.current) return

      const L = await import('leaflet')
      if (!isMounted || !containerRef.current || mapRef.current) return

      leafletModuleRef.current = L

      const map = L.map(containerRef.current, {
        center,
        zoom,
        zoomControl: true,
        attributionControl: false,
        fadeAnimation: false,
        zoomAnimation: false,
      })

      class LazyTileLayer extends L.TileLayer {
        override createTile(
          coords: LeafletType.Coords,
          done: LeafletType.DoneCallback,
        ): HTMLElement {
          const tile = super.createTile(coords, done) as HTMLImageElement
          tile.width = 256
          tile.height = 256
          tile.loading = 'lazy'
          return tile
        }
      }

      new LazyTileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        keepBuffer: 0,
      }).addTo(map)

      resizeObserver = new ResizeObserver(() => map.invalidateSize())
      resizeObserver.observe(containerRef.current)

      mapRef.current = map
      setMapReady(true)
    }

    void initMap()

    const currentMarkers = markersRef.current

    return () => {
      isMounted = false
      resizeObserver?.disconnect()
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
      currentMarkers.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const L = leafletModuleRef.current
    if (!map || !L) return

    const currentMarkers = markersRef.current

    const newSpaceIds = new Set(spaces.map((s) => s.id))
    if (
      unverifiedPin &&
      unverifiedPin.latitude !== null &&
      unverifiedPin.longitude !== null
    ) {
      newSpaceIds.add(unverifiedPin.id)
    }
    for (const [id, marker] of currentMarkers.entries()) {
      if (!newSpaceIds.has(id)) {
        marker.remove()
        currentMarkers.delete(id)
      }
    }

    for (const space of spaces) {
      if (space.latitude === null || space.longitude === null) continue

      const isActive = space.id === activeSpaceId
      const isHovered = space.id === hoveredSpaceId
      const icon = createSvgPin(L, space, isActive, isHovered)
      const zIndexOffset = isActive ? 1000 : isHovered ? 500 : 0

      let marker = currentMarkers.get(space.id)

      if (!marker) {
        const isFull =
          typeof space.total_units === 'number' &&
          space.total_units > 0 &&
          space.available_units === 0
        const openNow = isSpaceOpenNow(
          space.opens_at,
          space.closes_at,
          getManilaMinutesFromDate(new Date()),
        )
        const statusSummary = !openNow
          ? 'Closed'
          : isFull
            ? 'Full'
            : typeof space.available_units === 'number' &&
                typeof space.total_units === 'number' &&
                space.total_units > 0
              ? `${space.available_units} of ${space.total_units} seats open`
              : 'Open'

        marker = L.marker([space.latitude, space.longitude], {
          icon,
          title: `${space.name} — ${statusSummary}`,
          riseOnHover: true,
          zIndexOffset,
        }).addTo(map)

        marker.bindPopup(buildPopupHtml(space), {
          closeButton: true,
          offset: [0, -10],
        })

        marker.on('click', () => {
          onSelectSpace(space.id)
        })

        marker.on('mouseover', () => {
          onHoverSpace(space.id)
        })

        marker.on('mouseout', () => {
          onHoverSpace(null)
        })

        currentMarkers.set(space.id, marker)
      } else {
        marker.setIcon(icon)
        marker.setZIndexOffset(zIndexOffset)
        const currentPos = marker.getLatLng()
        if (currentPos.lat !== space.latitude || currentPos.lng !== space.longitude) {
          marker.setLatLng([space.latitude, space.longitude])
        }
        const nextPopupHtml = buildPopupHtml(space)
        const existingPopup = marker.getPopup()
        if (
          existingPopup &&
          existingPopup.getContent() !== nextPopupHtml &&
          map.hasLayer(marker)
        ) {
          marker.setPopupContent(nextPopupHtml)
        }
      }
    }

    if (
      unverifiedPin &&
      unverifiedPin.latitude !== null &&
      unverifiedPin.longitude !== null
    ) {
      const pinSvg = `
        <div style="position: relative; width: 48px; height: 48px; transform: scale(1.16); transform-origin: 24px 46px; z-index: 2000; cursor: pointer; display: flex; align-items: center; justify-content: center;">
          <svg width="30" height="40" viewBox="0 0 34 44" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0px 3px 6px rgba(23,60,45,0.38));">
            <path d="M17 0C7.611 0 0 7.611 0 17C0 28.5 17 44 17 44C17 44 34 28.5 34 17C34 7.611 26.389 0 17 0Z" fill="#9a7428" stroke="#173c2d" stroke-width="2.6"/>
            <circle cx="17" cy="16" r="7.5" fill="#f8f9f3"/>
            <circle cx="17" cy="16" r="4" fill="#9a7428"/>
          </svg>
        </div>
      `
      const icon = L.divIcon({
        className: 'custom-discovery-pin',
        html: pinSvg,
        iconSize: [48, 48],
        iconAnchor: [24, 46],
        popupAnchor: [0, -40],
      })
      const popupHtml = `
        <div style="min-width: 220px; max-width: 260px; font-family: var(--font-text, system-ui, sans-serif);">
          <span style="display: inline-block; padding: 2px 8px; border-radius: 6px; background: #faf3de; color: #523c10; font-size: 13px; font-weight: 500; margin-bottom: 6px;">${escapeHtml(unverifiedPin.statusLabel)}</span>
          <h2 style="margin: 0 0 4px; font-size: 16px; font-weight: 500; color: #173c2d;">${escapeHtml(unverifiedPin.name)}</h2>
          <p style="margin: 0; font-size: 13px; color: #173c2d;">${escapeHtml(unverifiedPin.address)}</p>
        </div>
      `
      let marker = currentMarkers.get(unverifiedPin.id)
      if (!marker) {
        marker = L.marker([unverifiedPin.latitude, unverifiedPin.longitude], {
          icon,
          title: `${unverifiedPin.name} (${unverifiedPin.statusLabel})`,
          riseOnHover: true,
          zIndexOffset: 2000,
        }).addTo(map)
        marker.bindPopup(popupHtml, { closeButton: true, offset: [0, -10] })
        marker.on('click', () => onSelectSpace(unverifiedPin.id))
        currentMarkers.set(unverifiedPin.id, marker)
      } else {
        marker.setIcon(icon)
        marker.setZIndexOffset(2000)
        marker.setLatLng([unverifiedPin.latitude, unverifiedPin.longitude])
        marker.setPopupContent(popupHtml)
      }
    }
  }, [
    mapReady,
    spaces,
    unverifiedPin,
    activeSpaceId,
    hoveredSpaceId,
    onSelectSpace,
    onHoverSpace,
  ])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const move = planMapMove({
      activeSpaceId,
      prevActiveSpaceId: prevActiveSpaceIdRef.current,
      focusRequest,
      lastFocusSeq: lastFocusSeqRef.current,
      currentZoom: map.getZoom(),
    })
    prevActiveSpaceIdRef.current = activeSpaceId
    if (move.kind === 'none' || !activeSpaceId) return
    if (move.kind === 'fly') lastFocusSeqRef.current = move.focusSeq

    const marker = markersRef.current.get(activeSpaceId)
    const openPopup = () => {
      if (marker && !marker.isPopupOpen()) marker.openPopup()
    }

    const activeSpace =
      spaces.find((s) => s.id === activeSpaceId) ??
      (unverifiedPin && unverifiedPin.id === activeSpaceId ? unverifiedPin : undefined)
    if (!activeSpace || activeSpace.latitude === null || activeSpace.longitude === null) {
      openPopup()
      return
    }
    const target: [number, number] = [activeSpace.latitude, activeSpace.longitude]

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (move.kind === 'pan') {
      openPopup()
      map.panTo(target, { animate: !reduceMotion, duration: 0.45 })
      return
    }

    const hidden = map.getSize().x === 0
    const alreadyCentered =
      map.getCenter().distanceTo(target) < 5 && map.getZoom() === move.zoom
    if (reduceMotion || hidden || alreadyCentered) {
      if (!alreadyCentered) {
        map.setView(target, move.zoom, { animate: false })
      }
      openPopup()
      return
    }
    map.flyTo(target, move.zoom, { duration: 0.55 })
    map.once('moveend', openPopup)
    return () => {
      map.off('moveend', openPopup)
    }
  }, [mapReady, activeSpaceId, spaces, unverifiedPin, focusRequest])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    function handlePopupLinkClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }
      const target = event.target as Element | null
      const anchor = target?.closest<HTMLAnchorElement>('a[href^="/spaces/"]')
      if (!anchor) return
      const href = anchor.getAttribute('href')
      if (!href) return

      event.preventDefault()
      if (!canInspectSeats && onRequireAuth) {
        const spaceId = decodeURIComponent(
          href.replace(/^\/spaces\//, '').split(/[?#]/)[0] ?? '',
        )
        const matched = spaces.find((s) => s.id === spaceId)
        onRequireAuth({ id: spaceId, name: matched?.name ?? 'this Space' })
        return
      }
      anchor.setAttribute('aria-busy', 'true')
      anchor.style.opacity = '0.8'
      anchor.textContent = 'Opening…'
      router.push(href)
    }

    container.addEventListener('click', handlePopupLinkClick)
    return () => {
      container.removeEventListener('click', handlePopupLinkClick)
    }
  }, [router, canInspectSeats, onRequireAuth, spaces])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const [lat, lng] = center
    const prev = prevViewRef.current
    if (prev.lat === lat && prev.lng === lng && prev.zoom === zoom) return

    prevViewRef.current = { lat, lng, zoom }
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    map.setView([lat, lng], zoom, { animate: !reduceMotion })
  }, [mapReady, center, zoom])

  const handleFitResults = useCallback(() => {
    const map = mapRef.current
    const L = leafletModuleRef.current
    if (!map || !L) return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const coords: [number, number][] = []
    for (const space of spaces) {
      if (space.latitude !== null && space.longitude !== null) {
        coords.push([space.latitude, space.longitude])
      }
    }
    if (
      unverifiedPin &&
      unverifiedPin.latitude !== null &&
      unverifiedPin.longitude !== null
    ) {
      coords.push([unverifiedPin.latitude, unverifiedPin.longitude])
    }

    if (coords.length === 0) {
      map.setView(center, zoom, { animate: !reduceMotion })
      return
    }
    const first = coords[0]
    if (coords.length === 1 && first) {
      map.setView(first, Math.max(zoom, 15), { animate: !reduceMotion })
      return
    }
    const bounds = L.latLngBounds(coords)
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15, animate: !reduceMotion })
  }, [spaces, unverifiedPin, center, zoom])

  return (
    <div className="wq-map">
      <div
        data-testid="discovery-map-container"
        className={className}
        ref={containerRef}
      />
      <div className="wq-map__floating-controls">
        <button
          type="button"
          onClick={handleFitResults}
          data-testid="map-fit-results"
          className="btn btn--secondary wq-map__fit-btn"
        >
          <LocateFixed className="size-4" aria-hidden="true" />
          <span>Fit results</span>
        </button>
      </div>
      <div className="wq-map__legend-pill" role="group" aria-label="Map pin legend">
        <span className="wq-map__legend-entry">
          <span
            className="wq-map__legend-swatch wq-map__legend-swatch--open"
            aria-hidden="true"
          />
          Open
        </span>
        <span className="wq-map__legend-entry">
          <span
            className="wq-map__legend-swatch wq-map__legend-swatch--muted"
            aria-hidden="true"
          />
          Full / closed
        </span>
        <span className="wq-map__legend-entry">
          <span
            className="wq-map__legend-swatch wq-map__legend-swatch--active"
            aria-hidden="true"
          />
          Selected
        </span>
      </div>
    </div>
  )
}
