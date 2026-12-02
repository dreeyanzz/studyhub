'use client'

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { List, Lock, Map as MapIcon, MapPin, X } from 'lucide-react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FreshnessBadge } from '@/components/space/freshness-badge'
import { createClient } from '@/lib/supabase/client'
import { FilterDrawer } from './filter-drawer'
import { FilterPanel, toggleFilterValue } from './filter-panel'
import { SearchBar } from './search-bar'
import { SpaceCardList } from './space-card-list'
import type { MapFocusRequest, UnverifiedFocusSpace } from './discovery-map'
import {
  getManilaMinutesFromDate,
  isSpaceOpen24h,
  isSpaceOpenLate,
  isSpaceOpenNow,
  type VerifiedSpaceSearchResult,
} from '@/lib/data/spaces'
import { resolveCampusCoordinates } from '@/lib/geo/campuses'
import { haversineDistance } from '@/lib/geo/haversine'
import { cn } from '@/lib/utils'
import {
  discoverySearchQuerySchema,
  type DiscoverySearchQuery,
  type HoursFilter,
  type PriceTier,
  type UnitTypeFilter,
} from '@/lib/validation/search'
import '../../discovery.css'

/**
 * The next card-click focus request for the discovery map: always a new `seq`, so the
 * map re-centres even when the same card is clicked twice (FR-1.1).
 */
export function nextMapFocus(
  prev: MapFocusRequest | null,
  spaceId: string,
): MapFocusRequest {
  return { spaceId, seq: (prev?.seq ?? 0) + 1 }
}

const DiscoveryMap = dynamic(() => import('./discovery-map'), {
  ssr: false,
  loading: () => (
    <div data-testid="discovery-map-loading" className="wq-map__loading">
      <MapIcon className="size-7" aria-hidden="true" />
      <span>Loading interactive map…</span>
    </div>
  ),
})

const DEFAULT_CEBU_CENTER: [number, number] = [10.3157, 123.8854]
const DEFAULT_CEBU_ZOOM = 13
const FOCUSED_SEARCH_ZOOM = 15

export function normalizeDiscoveryQuery(
  input?: Partial<DiscoverySearchQuery>,
): DiscoverySearchQuery {
  return {
    q: input?.q?.trim() || undefined,
    lat: input?.lat,
    lng: input?.lng,
    radiusKm: input?.radiusKm ?? 10,
    tags: input?.tags ? [...input.tags] : [],
    price: input?.price ? [...input.price] : [],
    hours: input?.hours ? [...input.hours] : [],
    unitType: input?.unitType ? [...input.unitType] : [],
  }
}

export function buildDiscoveryQueryString(query: DiscoverySearchQuery): string {
  const params = new URLSearchParams()

  if (query.q && query.q.trim().length > 0) {
    params.set('q', query.q.trim())
  }

  if (query.lat !== undefined && query.lng !== undefined) {
    params.set('lat', String(query.lat))
    params.set('lng', String(query.lng))
  }

  if (query.radiusKm !== undefined && query.radiusKm !== 10) {
    params.set('radiusKm', String(query.radiusKm))
  }

  for (const tag of query.tags) {
    params.append('tags', tag)
  }

  for (const tier of query.price) {
    params.append('price', tier)
  }

  for (const hour of query.hours) {
    params.append('hours', hour)
  }

  for (const unit of query.unitType) {
    params.append('unitType', unit)
  }

  return params.toString()
}

export function parseDiscoverySearchParams(
  searchParams: Pick<URLSearchParams, 'keys' | 'getAll'>,
): DiscoverySearchQuery {
  const raw: Record<string, string | string[]> = {}
  for (const key of new Set(searchParams.keys())) {
    const values = searchParams.getAll(key)
    raw[key] = values.length > 1 ? values : (values[0] ?? '')
  }

  const parsed = discoverySearchQuerySchema.safeParse(raw)
  return parsed.success ? normalizeDiscoveryQuery(parsed.data) : normalizeDiscoveryQuery()
}

export function resolveDiscoveryMapCenter(query: DiscoverySearchQuery): {
  center: [number, number]
  zoom: number
} {
  if (query.lat !== undefined && query.lng !== undefined) {
    return {
      center: [query.lat, query.lng],
      zoom: FOCUSED_SEARCH_ZOOM,
    }
  }

  if (query.q) {
    const campus = resolveCampusCoordinates(query.q)
    if (campus) {
      return {
        center: [campus.latitude, campus.longitude],
        zoom: FOCUSED_SEARCH_ZOOM,
      }
    }
  }

  return {
    center: DEFAULT_CEBU_CENTER,
    zoom: DEFAULT_CEBU_ZOOM,
  }
}

export function filterSpacesClientSide(
  spaces: VerifiedSpaceSearchResult[],
  query: DiscoverySearchQuery,
  now: Date = new Date(),
): VerifiedSpaceSearchResult[] {
  let centerLat = query.lat
  let centerLng = query.lng
  let searchRadius = query.radiusKm ?? 10
  let textFilter = query.q?.trim()
  let isGeoSearch = centerLat !== undefined && centerLng !== undefined

  if (!isGeoSearch && textFilter) {
    const campus = resolveCampusCoordinates(textFilter)
    if (campus) {
      centerLat = campus.latitude
      centerLng = campus.longitude
      searchRadius = campus.radiusKm
      isGeoSearch = true
      textFilter = undefined
    }
  }

  const currentManilaMinutes = getManilaMinutesFromDate(now)
  const results: VerifiedSpaceSearchResult[] = []

  for (const space of spaces) {
    if (query.tags.length > 0) {
      const spaceTagIds = new Set(space.curated_tags.map((t) => t.id))
      const matchesAllTags = query.tags.every((tagId) => spaceTagIds.has(tagId))
      if (!matchesAllTags) continue
    }

    if (query.price.length > 0 && !query.price.includes(space.price_tier)) {
      continue
    }

    if (query.unitType.length > 0) {
      const spaceUnitTypes = space.unit_types ?? []
      const matchesUnitType = query.unitType.some((ut) => spaceUnitTypes.includes(ut))
      if (!matchesUnitType) continue
    }

    if (query.hours.length > 0) {
      let matchesAllHours = true
      for (const hourCrit of query.hours) {
        if (
          hourCrit === 'open_now' &&
          !isSpaceOpenNow(space.opens_at, space.closes_at, currentManilaMinutes)
        ) {
          matchesAllHours = false
          break
        }
        if (
          hourCrit === 'open_late' &&
          !isSpaceOpenLate(space.opens_at, space.closes_at)
        ) {
          matchesAllHours = false
          break
        }
        if (hourCrit === 'open_24h' && !isSpaceOpen24h(space.opens_at, space.closes_at)) {
          matchesAllHours = false
          break
        }
      }
      if (!matchesAllHours) continue
    }

    if (textFilter) {
      const needle = textFilter.toLowerCase()
      const matchesName = space.name.toLowerCase().includes(needle)
      const matchesAddress = space.address.toLowerCase().includes(needle)
      if (!matchesName && !matchesAddress) continue
    }

    let distanceKm = space.distance_km
    if (centerLat !== undefined && centerLng !== undefined) {
      if (space.latitude === null || space.longitude === null) {
        if (isGeoSearch) continue
      } else {
        const dist = haversineDistance(
          centerLat,
          centerLng,
          space.latitude,
          space.longitude,
        )
        if (isGeoSearch && dist > searchRadius) {
          continue
        }
        distanceKm = Math.round(dist * 10) / 10
      }
    }

    results.push({
      ...space,
      distance_km: distanceKm,
    })
  }

  if (isGeoSearch) {
    results.sort((a, b) => {
      if (a.distance_km === null) return 1
      if (b.distance_km === null) return -1
      return a.distance_km - b.distance_km
    })
  }

  return results
}

export type DiscoverySortOption = 'default' | 'open_now' | 'rating' | 'nearest'

export function sortSpacesClientSide(
  spaces: VerifiedSpaceSearchResult[],
  sortBy: DiscoverySortOption,
  now: Date = new Date(),
): VerifiedSpaceSearchResult[] {
  if (sortBy === 'default' || spaces.length <= 1) {
    return spaces
  }

  const sorted = [...spaces]

  if (sortBy === 'open_now') {
    const currentManilaMinutes = getManilaMinutesFromDate(now)
    sorted.sort((a, b) => {
      const aOpen = isSpaceOpenNow(a.opens_at, a.closes_at, currentManilaMinutes) ? 1 : 0
      const bOpen = isSpaceOpenNow(b.opens_at, b.closes_at, currentManilaMinutes) ? 1 : 0
      return bOpen - aOpen
    })
    return sorted
  }

  if (sortBy === 'rating') {
    sorted.sort((a, b) => {
      const aRating = a.avg_overall ?? -1
      const bRating = b.avg_overall ?? -1
      if (bRating !== aRating) return bRating - aRating
      return b.review_count - a.review_count
    })
    return sorted
  }

  sorted.sort((a, b) => {
    const aDist = a.distance_km ?? Number.POSITIVE_INFINITY
    const bDist = b.distance_km ?? Number.POSITIVE_INFINITY
    return aDist - bDist
  })
  return sorted
}

function DiscoveryUrlSync({
  pathname,
  lastWrittenQsRef,
  navigateRef,
  onSyncFromUrl,
}: {
  pathname: string
  lastWrittenQsRef: React.RefObject<string | null>
  navigateRef: React.RefObject<((queryString: string) => void) | null>
  onSyncFromUrl: (nextQuery: DiscoverySearchQuery) => void
}) {
  const searchParams = useSearchParams()
  const currentQs = searchParams.toString()

  useEffect(() => {
    navigateRef.current = (queryString: string) => {
      const nextHref = queryString ? `${pathname}?${queryString}` : pathname
      lastWrittenQsRef.current = queryString
      window.history.replaceState(null, '', nextHref)
    }
    return () => {
      navigateRef.current = null
    }
  }, [pathname, navigateRef, lastWrittenQsRef])

  useEffect(() => {
    if (lastWrittenQsRef.current === null && currentQs === '') {
      lastWrittenQsRef.current = ''
      return
    }
    if (lastWrittenQsRef.current === currentQs) {
      return
    }
    lastWrittenQsRef.current = currentQs
    onSyncFromUrl(parseDiscoverySearchParams(new URLSearchParams(currentQs)))
  }, [currentQs, lastWrittenQsRef, onSyncFromUrl])

  return null
}

const arrow = (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
)

export interface DiscoveryShellProps {
  spaces: VerifiedSpaceSearchResult[]
  initialQuery?: Partial<DiscoverySearchQuery>
  initialFocusSpaceId?: string
  unverifiedFocusSpace?: UnverifiedFocusSpace | null
  initialAuthenticated?: boolean
  onQueryChange?: (nextQuery: DiscoverySearchQuery, queryString: string) => void
  className?: string
}

interface AuthPromptState {
  title: string
  description: string
  returnUrl: string
}

/**
 * DiscoveryShell coordinates the search bar, multi-criteria curated filter panel,
 * mobile filter drawer, and disciplined 12-column split layout between the scrollable
 * Space card feed and interactive Leaflet map (STORY-08, FR-1.1, FR-1.2, D-003, D-012, STORY-17).
 *
 * Signed-out visitors can search Spaces by campus, street, or name; logging in unlocks
 * curated filters, location search, sorting, and inspecting Space seat maps.
 */
export function DiscoveryShell({
  spaces,
  initialQuery,
  initialFocusSpaceId,
  unverifiedFocusSpace = null,
  initialAuthenticated = false,
  onQueryChange,
  className,
}: DiscoveryShellProps) {
  const pathname = usePathname()
  const shouldReduceMotion = useReducedMotion()
  const navigateRef = useRef<((queryString: string) => void) | null>(null)
  const lastWrittenQsRef = useRef<string | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(initialAuthenticated)
  const [authPrompt, setAuthPrompt] = useState<AuthPromptState | null>(null)

  useEffect(() => {
    if (initialAuthenticated) return
    let active = true
    let unsubscribe: (() => void) | undefined

    async function initAuth() {
      try {
        const supabase = createClient()
        const {
          data: { session },
        } = await supabase.auth.getSession()
        if (active) setIsAuthenticated(Boolean(session))
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          if (active) setIsAuthenticated(Boolean(nextSession))
        })
        if (!active) {
          subscription.unsubscribe()
          return
        }
        unsubscribe = () => subscription.unsubscribe()
      } catch {
        if (active) setIsAuthenticated(false)
      }
    }

    void initAuth()
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [initialAuthenticated])

  useEffect(() => {
    if (!authPrompt) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAuthPrompt(null)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [authPrompt])

  const promptForSpaceInspect = useCallback(
    (space: Pick<VerifiedSpaceSearchResult, 'id' | 'name'>) => {
      setAuthPrompt({
        title: `Log in to inspect seats`,
        description: `Sign in to view ${space.name}'s live seat map and hold an exact unit for ₱50.`,
        returnUrl: `/spaces/${space.id}`,
      })
    },
    [],
  )

  const promptForFeature = useCallback((featureLabel: string) => {
    setAuthPrompt({
      title: 'Log in for full access',
      description: `Sign in to use ${featureLabel}, filter by Wi-Fi, outlets and hours, and inspect live seat maps.`,
      returnUrl: '/spaces',
    })
  }, [])

  const [query, setQuery] = useState<DiscoverySearchQuery>(() =>
    normalizeDiscoveryQuery(initialQuery),
  )
  const handleSyncFromUrl = useCallback((nextQuery: DiscoverySearchQuery) => {
    setQuery(nextQuery)
  }, [])
  const resolvedInitialFocusId = initialFocusSpaceId ?? unverifiedFocusSpace?.id ?? null
  const [initialTargetActive, setInitialTargetActive] = useState(
    Boolean(resolvedInitialFocusId),
  )
  const [activeSpaceId, setActiveSpaceId] = useState<string | null>(
    resolvedInitialFocusId,
  )
  const [hoveredSpaceId, setHoveredSpaceId] = useState<string | null>(null)
  const [mapFocus, setMapFocus] = useState<MapFocusRequest | null>(() =>
    resolvedInitialFocusId ? { spaceId: resolvedInitialFocusId, seq: 1 } : null,
  )
  const [mobileView, setMobileView] = useState<'list' | 'map'>(
    resolvedInitialFocusId ? 'map' : 'list',
  )
  const [sortBy, setSortBy] = useState<DiscoverySortOption>('default')

  const applyNextQuery = (nextQuery: DiscoverySearchQuery) => {
    setInitialTargetActive(false)
    setQuery(nextQuery)
    const qs = buildDiscoveryQueryString(nextQuery)
    onQueryChange?.(nextQuery, qs)
    navigateRef.current?.(qs)
  }

  const handleSearchChange = (q: string) => {
    applyNextQuery({
      ...query,
      q: q.trim() || undefined,
      lat: undefined,
      lng: undefined,
    })
  }

  const handleLocationSelect = (lat: number, lng: number) => {
    applyNextQuery({
      ...query,
      lat,
      lng,
    })
  }

  const handleClearLocation = () => {
    applyNextQuery({
      ...query,
      lat: undefined,
      lng: undefined,
    })
  }

  const handleToggleTag = (tagId: string) => {
    applyNextQuery({
      ...query,
      tags: toggleFilterValue(query.tags, tagId),
    })
  }

  const handleTogglePrice = (tier: PriceTier) => {
    applyNextQuery({
      ...query,
      price: toggleFilterValue(query.price, tier),
    })
  }

  const handleToggleHours = (hours: HoursFilter) => {
    applyNextQuery({
      ...query,
      hours: toggleFilterValue(query.hours, hours),
    })
  }

  const handleToggleUnitType = (unitType: UnitTypeFilter) => {
    applyNextQuery({
      ...query,
      unitType: toggleFilterValue(query.unitType, unitType),
    })
  }

  const handleClearAllFilters = () => {
    applyNextQuery({
      q: undefined,
      lat: undefined,
      lng: undefined,
      radiusKm: 10,
      tags: [],
      price: [],
      hours: [],
      unitType: [],
    })
  }

  const displayedSpaces = useMemo(
    () => sortSpacesClientSide(filterSpacesClientSide(spaces, query), sortBy),
    [spaces, query, sortBy],
  )

  const { center: mapCenter, zoom: mapZoom } = useMemo(() => {
    if (initialTargetActive) {
      if (
        unverifiedFocusSpace &&
        unverifiedFocusSpace.latitude !== null &&
        unverifiedFocusSpace.longitude !== null
      ) {
        return {
          center: [unverifiedFocusSpace.latitude, unverifiedFocusSpace.longitude] as [
            number,
            number,
          ],
          zoom: 16,
        }
      }
      if (initialFocusSpaceId) {
        const target = spaces.find((s) => s.id === initialFocusSpaceId)
        if (target && target.latitude !== null && target.longitude !== null) {
          return {
            center: [target.latitude, target.longitude] as [number, number],
            zoom: 16,
          }
        }
      }
    }
    return resolveDiscoveryMapCenter(query)
  }, [initialTargetActive, initialFocusSpaceId, unverifiedFocusSpace, spaces, query])

  const activeFilters = useMemo(
    () => ({
      tags: query.tags,
      price: query.price,
      hours: query.hours,
      unitType: query.unitType,
    }),
    [query.tags, query.price, query.hours, query.unitType],
  )

  const handleSelectSpace = (id: string) => {
    setInitialTargetActive(false)
    setActiveSpaceId(id)
  }

  const handleSelectSpaceFromCard = (id: string) => {
    setActiveSpaceId(id)
    setMapFocus((prev) => nextMapFocus(prev, id))
  }

  const handleHoverSpace = (id: string | null) => {
    setHoveredSpaceId(id)
  }

  const toggleMobileView = () => {
    setMobileView((prev) => (prev === 'list' ? 'map' : 'list'))
  }

  const focusedId = hoveredSpaceId ?? activeSpaceId
  const focusedVerified = focusedId
    ? displayedSpaces.find((s) => s.id === focusedId)
    : null
  const focusedUnverified =
    !focusedVerified && unverifiedFocusSpace && focusedId === unverifiedFocusSpace.id
      ? unverifiedFocusSpace
      : null
  const openCount = useMemo(
    () =>
      displayedSpaces.filter((s) =>
        isSpaceOpenNow(s.opens_at, s.closes_at, getManilaMinutesFromDate(new Date())),
      ).length,
    [displayedSpaces],
  )

  const mobileToggleControl = (
    <div className="wq-mobile-toggle-wrap">
      <div aria-live="polite" className="sr-only">
        {mobileView === 'list'
          ? 'Showing list view'
          : `Showing map view, ${displayedSpaces.length} study ${
              displayedSpaces.length === 1 ? 'Space' : 'Spaces'
            } found`}
      </div>
      <button
        type="button"
        onClick={toggleMobileView}
        data-testid="mobile-view-toggle"
        aria-label={mobileView === 'list' ? 'Show map view' : 'Show list view'}
        className="btn btn--secondary wq-mobile-toggle"
      >
        {mobileView === 'list' ? (
          <>
            <MapIcon className="wq-filter-trigger__icon" aria-hidden="true" />
            <span>Map view</span>
          </>
        ) : (
          <>
            <List className="wq-filter-trigger__icon" aria-hidden="true" />
            <span>List view</span>
          </>
        )}
      </button>
    </div>
  )

  return (
    <div className={cn('wq-disc', className)} data-testid="discovery-shell">
      {pathname !== null && (
        <Suspense fallback={null}>
          <DiscoveryUrlSync
            pathname={pathname}
            lastWrittenQsRef={lastWrittenQsRef}
            navigateRef={navigateRef}
            onSyncFromUrl={handleSyncFromUrl}
          />
        </Suspense>
      )}

      <div className="wq-disc__controls">
        <SearchBar
          key={query.q ?? ''}
          query={query.q ?? ''}
          lat={query.lat}
          lng={query.lng}
          onSearchChange={handleSearchChange}
          onLocationSelect={handleLocationSelect}
          onClearLocation={handleClearLocation}
          canUseLocation={isAuthenticated}
          onRequireLocationAuth={() => promptForFeature('location search')}
          trailingSlot={
            isAuthenticated ? (
              <div className="wq-disc__desktop-filters">
                <FilterPanel
                  filters={activeFilters}
                  onToggleTag={handleToggleTag}
                  onTogglePrice={handleTogglePrice}
                  onToggleHours={handleToggleHours}
                  onToggleUnitType={handleToggleUnitType}
                  onClearAll={handleClearAllFilters}
                />
              </div>
            ) : undefined
          }
        />

        {isAuthenticated ? (
          <FilterDrawer
            filters={activeFilters}
            resultCount={displayedSpaces.length}
            onToggleTag={handleToggleTag}
            onTogglePrice={handleTogglePrice}
            onToggleHours={handleToggleHours}
            onToggleUnitType={handleToggleUnitType}
            onClearAll={handleClearAllFilters}
            trailingControl={mobileToggleControl}
          />
        ) : (
          <div className="wq-auth-gate-bar" role="region" aria-label="Member features">
            <div className="wq-auth-gate-bar__text">
              <Lock className="size-4 shrink-0" aria-hidden="true" />
              <span>
                You can search Spaces as a guest. Log in to filter by amenities, sort
                results, and inspect seats.
              </span>
            </div>
            <div className="wq-auth-gate-bar__actions">
              <button
                type="button"
                onClick={() => promptForFeature('filters and seat maps')}
                className="btn btn--secondary wq-auth-gate-bar__btn"
              >
                Log in for full access
              </button>
              <div className="wq-drawer-wrap">{mobileToggleControl}</div>
            </div>
          </div>
        )}
      </div>

      {/* Disciplined 12-column split workspace: list left (6 cols), map right (6 cols) */}
      <div className="wq-disc__split">
        <div
          role="region"
          aria-label="Study Spaces list"
          className={cn(
            'wq-disc__pane wq-disc__pane--list',
            mobileView === 'map' && 'wq-disc__pane--hidden-mobile',
          )}
        >
          <SpaceCardList
            spaces={displayedSpaces}
            activeSpaceId={activeSpaceId}
            hoveredSpaceId={hoveredSpaceId}
            onSelectSpace={handleSelectSpaceFromCard}
            onHoverSpace={handleHoverSpace}
            onClearFilters={handleClearAllFilters}
            canInspectSeats={isAuthenticated}
            onRequireAuth={promptForSpaceInspect}
            headerAction={
              isAuthenticated ? (
                <div className="wq-sort">
                  <label htmlFor="discovery-sort" className="wq-sort__label">
                    Sort
                  </label>
                  <select
                    id="discovery-sort"
                    data-testid="discovery-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as DiscoverySortOption)}
                    className="wq-sort__select"
                  >
                    <option value="default">Recommended</option>
                    <option value="open_now">Open now first</option>
                    <option value="rating">Highest rated</option>
                    <option value="nearest">Nearest</option>
                  </select>
                </div>
              ) : undefined
            }
          />
        </div>

        <div
          role="region"
          aria-label="Interactive discovery map"
          className={cn(
            'wq-disc__pane wq-disc__pane--map',
            mobileView === 'list' && 'wq-disc__pane--hidden-mobile',
          )}
        >
          <div className="wq-disc__map-frame">
            <DiscoveryMap
              spaces={displayedSpaces}
              activeSpaceId={activeSpaceId}
              hoveredSpaceId={hoveredSpaceId}
              onSelectSpace={handleSelectSpace}
              onHoverSpace={handleHoverSpace}
              canInspectSeats={isAuthenticated}
              onRequireAuth={promptForSpaceInspect}
              focusRequest={mapFocus}
              unverifiedPin={unverifiedFocusSpace}
              center={mapCenter}
              zoom={mapZoom}
            />
          </div>

          <div className="wq-glance">
            <AnimatePresence mode="wait" initial={false}>
              {focusedUnverified ? (
                <motion.div
                  key={`unverified-${focusedUnverified.id}`}
                  className="wq-glance__row"
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="wq-glance__info">
                    <span className="wq-glance__eyebrow wq-glance__eyebrow--warn">
                      {focusedUnverified.statusLabel} · Not public
                    </span>
                    <p className="wq-glance__name">{focusedUnverified.name}</p>
                    <p className="wq-glance__addr">
                      <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{focusedUnverified.address}</span>
                    </p>
                  </div>
                  <Link
                    href={`/admin/verification?tab=${focusedUnverified.status}`}
                    className="link wq-glance__cta"
                  >
                    Back to queue{arrow}
                  </Link>
                </motion.div>
              ) : focusedVerified ? (
                <motion.div
                  key={`verified-${focusedVerified.id}`}
                  className="wq-glance__row"
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="wq-glance__info">
                    <span className="wq-glance__eyebrow">
                      {hoveredSpaceId === focusedVerified.id
                        ? 'Previewing on map'
                        : 'Selected Space'}
                      {focusedVerified.host_updated_at && (
                        <>
                          {' · '}
                          <FreshnessBadge date={focusedVerified.host_updated_at} />
                        </>
                      )}
                    </span>
                    <p className="wq-glance__name">{focusedVerified.name}</p>
                    <p className="wq-glance__addr">
                      <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{focusedVerified.address}</span>
                    </p>
                  </div>
                  <Link
                    href={`/spaces/${focusedVerified.id}`}
                    prefetch={false}
                    onClick={(event) => {
                      if (!isAuthenticated) {
                        event.preventDefault()
                        promptForSpaceInspect({
                          id: focusedVerified.id,
                          name: focusedVerified.name,
                        })
                      }
                    }}
                    className="link wq-glance__cta"
                  >
                    Inspect seats{arrow}
                  </Link>
                </motion.div>
              ) : (
                <motion.div
                  key="summary"
                  className="wq-glance__row"
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="wq-glance__info">
                    <p className="wq-glance__name">
                      {displayedSpaces.length} verified{' '}
                      {displayedSpaces.length === 1 ? 'Space' : 'Spaces'} ·{' '}
                      <span className="wq-glance__open">{openCount} open now</span>
                    </p>
                    <p className="wq-glance__addr">
                      {isAuthenticated
                        ? 'Select any Space card to centre its pin, or click a pin to inspect its seat map.'
                        : 'Search by campus, street, or Space name. Log in to inspect seat maps.'}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {authPrompt && (
          <div className="wq-auth-modal-portal">
            <motion.button
              type="button"
              tabIndex={-1}
              aria-label="Close login prompt"
              onClick={() => setAuthPrompt(null)}
              className="wq-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="wq-auth-modal-title"
              data-testid="discovery-login-prompt"
              className="wq-auth-modal"
              initial={
                shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 16 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }
              }
              transition={
                shouldReduceMotion
                  ? { duration: 0.12 }
                  : { type: 'spring', stiffness: 380, damping: 28 }
              }
            >
              <div className="wq-auth-modal__head">
                <div className="wq-auth-modal__badge">
                  <Lock className="size-4" aria-hidden="true" />
                  <span>Account required</span>
                </div>
                <button
                  type="button"
                  aria-label="Close login prompt"
                  onClick={() => setAuthPrompt(null)}
                  className="wq-drawer-sheet__close"
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              </div>
              <h3 id="wq-auth-modal-title" className="wq-auth-modal__title">
                {authPrompt.title}
              </h3>
              <p className="wq-auth-modal__body">{authPrompt.description}</p>
              <div className="wq-auth-modal__actions">
                <Link
                  href={`/login?returnUrl=${encodeURIComponent(authPrompt.returnUrl)}`}
                  className="btn btn--primary"
                >
                  Log in{arrow}
                </Link>
                <Link
                  href={`/register?returnUrl=${encodeURIComponent(authPrompt.returnUrl)}`}
                  className="btn btn--secondary"
                >
                  Create an account
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
