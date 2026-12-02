'use client'

import type * as LeafletType from 'leaflet'
import { LocateFixed } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { PRICE_TIER_LABELS } from '@/components/discovery/price-tier-badge'
import { formatReviewRating } from '@/components/review/review-rating'
import { isSpaceOpen24h, type VerifiedSpaceSearchResult } from '@/lib/data/spaces'
import { formatHostFreshness } from '@/lib/space/freshness'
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
 * Worq palette pin colours by price tier — Botanical Emerald, Coastal Slate,
 * Lamp Brass, and Deep Pine (zero violet/purple).
 */
export function getPinColor(tier: PriceTier): string {
  switch (tier) {
    case 'free':
      return '#215c3f'
    case 'budget':
      return '#2b5d7c'
    case 'standard':
      return '#9a7428'
    case 'premium':
    default:
      return '#173c2d'
  }
}

/**
 * Creates a crisp architectural Worq SVG map pin DivIcon with clean active/hover
 * emphasis (zero overlapping floating text banners across dense pins).
 */
function createSvgPin(
  L: typeof LeafletType,
  space: Pick<VerifiedSpaceSearchResult, 'price_tier'>,
  isActive: boolean,
  isHovered: boolean,
) {
  const color = isActive ? '#b79248' : getPinColor(space.price_tier)
  const isElevated = isActive || isHovered
  const scale = isActive ? 1.18 : isHovered ? 1.08 : 1.0
  const zIndex = isActive ? 1000 : isHovered ? 900 : 500
  const stroke = isActive ? '#173c2d' : '#f8f9f3'

  const svg = `
    <div style="position: relative; width: 44px; height: 44px; transform: scale(${scale}); transform-origin: 22px 42px; transition: transform 0.15s cubic-bezier(0.2, 0.8, 0.2, 1); z-index: ${zIndex}; cursor: pointer; display: flex; align-items: center; justify-content: center;">
      <svg width="30" height="40" viewBox="0 0 34 44" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0px 3px 5px rgba(23,60,45,0.34));">
        <path d="M17 0C7.611 0 0 7.611 0 17C0 28.5 17 44 17 44C17 44 34 28.5 34 17C34 7.611 26.389 0 17 0Z" fill="${color}" stroke="${stroke}" stroke-width="${isElevated ? '2.6' : '1.8'}"/>
        <circle cx="17" cy="16" r="7.5" fill="#f8f9f3"/>
        <circle cx="17" cy="16" r="4" fill="${isActive ? '#173c2d' : color}"/>
      </svg>
    </div>
  `

  return L.divIcon({
    className: 'custom-discovery-pin',
    html: svg,
    iconSize: [44, 44],
    iconAnchor: [22, 42],
    popupAnchor: [0, -40],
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

export function buildPopupHtml(
  space: Pick<
    VerifiedSpaceSearchResult,
    | 'id'
    | 'name'
    | 'address'
    | 'price_tier'
    | 'distance_km'
    | 'curated_tags'
    | 'review_count'
    | 'avg_overall'
    | 'available_units'
    | 'total_units'
    | 'host_updated_at'
  > & { opens_at?: string; closes_at?: string },
): string {
  const rating = formatReviewRating(space.avg_overall, space.review_count)
  const ratingHtml = `<div style="font-size: 13px; color: #173c2d; font-weight: ${rating.hasReviews ? '500' : '400'}; margin-top: 6px;">${escapeHtml(rating.text)}</div>`

  const availabilityHtml =
    typeof space.total_units === 'number' &&
    space.total_units > 0 &&
    typeof space.available_units === 'number'
      ? `<div style="font-size: 13px; color: #173c2d; font-weight: 500; margin-top: 4px;">${escapeHtml(`${space.available_units} of ${space.total_units} units available`)}${
          space.host_updated_at
            ? ` · ${escapeHtml(formatHostFreshness(space.host_updated_at))}`
            : ''
        }</div>`
      : ''

  const distance =
    space.distance_km !== null
      ? `<div style="font-size: 13px; color: #215c3f; font-weight: 500; margin-top: 3px;">${escapeHtml(String(space.distance_km))} km away</div>`
      : ''

  const hours =
    space.opens_at && space.closes_at
      ? `<div style="font-size: 13px; font-family: var(--font-mono, monospace); color: #173c2d; margin-top: 4px;">${escapeHtml(
          isSpaceOpen24h(space.opens_at, space.closes_at)
            ? 'Open 24 Hours'
            : `${space.opens_at.slice(0, 5)} – ${space.closes_at.slice(0, 5)}`,
        )}</div>`
      : ''

  const tags =
    space.curated_tags.length > 0
      ? `<div style="display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px;">${space.curated_tags
          .slice(0, 4)
          .map(
            (tag) =>
              `<span style="font-size: 13px; font-weight: 400; padding: 2px 8px; border-radius: 6px; border: 1px solid rgba(23,60,45,0.14); background: #e5eddc; color: #173c2d;">${escapeHtml(tag.label)}</span>`,
          )
          .join('')}</div>`
      : ''

  return `
    <div style="font-family: var(--font-text, var(--font-outfit, system-ui, sans-serif)); min-width: 230px; padding: 2px;">
      <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;">
        <h3 style="margin: 0; font-family: var(--font-display, var(--font-outfit, system-ui, sans-serif)); font-size: 17px; font-weight: 500; color: #173c2d; line-height: 1.25; letter-spacing: -0.02em;">${escapeHtml(space.name)}</h3>
        <span style="font-size: 13px; font-weight: 500; padding: 2px 8px; border-radius: 6px; background: #e5eddc; color: #173c2d; white-space: nowrap;">${escapeHtml(PRICE_TIER_LABELS[space.price_tier])}</span>
      </div>
      <div style="font-size: 13px; color: #173c2d; margin-top: 4px; line-height: 1.4;">${escapeHtml(space.address)}</div>
      ${availabilityHtml}
      ${hours}
      ${ratingHtml}
      ${distance}
      ${tags}
      <div style="margin-top: 12px; padding-top: 8px;">
        <a href="/spaces/${encodeURIComponent(space.id)}" style="display: inline-flex; align-items: center; justify-content: center; width: 100%; min-height: 44px; text-align: center; background: #215c3f; color: #f8f9f3; padding: 8px 16px; border-radius: 8px; font-size: 14px; font-weight: 500; text-decoration: none;">Inspect seats</a>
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

      const LazyTileLayer = L.TileLayer.extend({
        createTile(coords: LeafletType.Coords, done: LeafletType.DoneCallback) {
          const tile = L.TileLayer.prototype.createTile.call(
            this,
            coords,
            done,
          ) as HTMLImageElement
          tile.width = 256
          tile.height = 256
          tile.loading = 'lazy'
          return tile
        },
      }) as unknown as new (
        urlTemplate: string,
        options?: LeafletType.TileLayerOptions,
      ) => LeafletType.TileLayer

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
        marker = L.marker([space.latitude, space.longitude], {
          icon,
          title: space.name,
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
        marker.setLatLng([space.latitude, space.longitude])
        marker.setPopupContent(buildPopupHtml(space))
      }
    }

    if (
      unverifiedPin &&
      unverifiedPin.latitude !== null &&
      unverifiedPin.longitude !== null
    ) {
      const pinSvg = `
        <div style="position: relative; width: 44px; height: 44px; transform: scale(1.16); transform-origin: 22px 42px; z-index: 2000; cursor: pointer; display: flex; align-items: center; justify-content: center;">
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
        iconSize: [44, 44],
        iconAnchor: [22, 42],
        popupAnchor: [0, -40],
      })
      const popupHtml = `
        <div style="min-width: 220px; max-width: 260px; font-family: var(--font-text, system-ui, sans-serif);">
          <span style="display: inline-block; padding: 2px 8px; border-radius: 6px; background: #faf3de; color: #523c10; font-size: 13px; font-weight: 500; margin-bottom: 6px;">${escapeHtml(unverifiedPin.statusLabel)}</span>
          <h3 style="margin: 0 0 4px; font-size: 16px; font-weight: 500; color: #173c2d;">${escapeHtml(unverifiedPin.name)}</h3>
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

    if (move.kind === 'pan') {
      openPopup()
      map.panTo(target, { animate: true, duration: 0.45 })
      return
    }

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const hidden = map.getSize().x === 0
    if (reduceMotion || hidden) {
      map.setView(target, move.zoom, { animate: false })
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
    map.setView([lat, lng], zoom, { animate: true })
  }, [mapReady, center, zoom])

  const spacesWithCoords = spaces.filter(
    (s): s is VerifiedSpaceSearchResult & { latitude: number; longitude: number } =>
      s.latitude !== null && s.longitude !== null,
  )

  function handleFitAll() {
    const map = mapRef.current
    const L = leafletModuleRef.current
    if (!map || !L || spacesWithCoords.length === 0) return
    const first = spacesWithCoords[0]
    if (spacesWithCoords.length === 1 && first) {
      map.setView([first.latitude, first.longitude], 15, {
        animate: true,
      })
      return
    }
    const bounds = L.latLngBounds(
      spacesWithCoords.map((s) => [s.latitude, s.longitude] as [number, number]),
    )
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: true })
  }

  return (
    <div className="wq-map">
      <div
        data-testid="discovery-map-container"
        className={className}
        ref={containerRef}
      />

      <div className="wq-map__toolbar">
        <div aria-label="Map pin price tiers" className="wq-map__legend">
          {(
            [
              ['free', 'Free'],
              ['budget', 'Budget'],
              ['standard', 'Standard'],
              ['premium', 'Premium'],
            ] as const
          ).map(([tier, label]) => (
            <span key={tier} className="wq-map__legend-item">
              <span
                aria-hidden="true"
                className="wq-map__legend-dot"
                style={{ backgroundColor: getPinColor(tier) }}
              />
              <span>{label}</span>
            </span>
          ))}
        </div>

        {spacesWithCoords.length > 0 ? (
          <button
            type="button"
            onClick={handleFitAll}
            className="btn btn--secondary wq-map__fit-btn"
          >
            <LocateFixed className="size-4 shrink-0" aria-hidden="true" />
            <span>Fit all Spaces</span>
          </button>
        ) : (
          spaces.length > 0 && (
            <span role="status" className="wq-map__notice">
              No map coordinates set yet
            </span>
          )
        )}
      </div>
    </div>
  )
}
