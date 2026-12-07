'use client'

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowUpDown, ChevronDown, List, Map as MapIcon, X } from 'lucide-react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { createPortal } from 'react-dom'

const emptySubscribe = () => () => {}
import { createClient } from '@/lib/supabase/client'
import { FilterDrawer } from './filter-drawer'
import {
  CURATED_TAG_GROUPS,
  FilterPanel,
  HOURS_FILTER_OPTIONS,
  PRICE_TIER_FILTER_OPTIONS,
  UNIT_TYPE_FILTER_OPTIONS,
  toggleCategoryTag,
  toggleFilterValue,
} from './filter-panel'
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
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  )
  const navigateRef = useRef<((queryString: string) => void) | null>(null)
  const lastWrittenQsRef = useRef<string | null>(null)
  const [authStatus, setAuthStatus] = useState<
    'loading' | 'authenticated' | 'unauthenticated'
  >(initialAuthenticated ? 'authenticated' : 'loading')
  const canInspectSeats = authStatus !== 'unauthenticated'
  const [authPrompt, setAuthPrompt] = useState<AuthPromptState | null>(null)
  const authModalRef = useRef<HTMLDivElement>(null)
  const authReturnFocusRef = useRef<HTMLElement | null>(null)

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
        if (active) setAuthStatus(session ? 'authenticated' : 'unauthenticated')
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          if (active) setAuthStatus(nextSession ? 'authenticated' : 'unauthenticated')
        })
        if (!active) {
          subscription.unsubscribe()
          return
        }
        unsubscribe = () => subscription.unsubscribe()
      } catch {
        if (active) setAuthStatus('unauthenticated')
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
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    authReturnFocusRef.current = document.activeElement as HTMLElement | null

    const dialog = authModalRef.current
    dialog?.querySelector<HTMLElement>('.wq-auth-modal__close')?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAuthPrompt(null)
        return
      }
      if (event.key !== 'Tab' || !dialog) return
      const focusables = dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (!first || !last) return

      const focusInside = dialog.contains(document.activeElement)
      if (event.shiftKey && (!focusInside || document.activeElement === first)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (!focusInside || document.activeElement === last)) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
      authReturnFocusRef.current?.focus()
    }
  }, [authPrompt])

  const promptForSpaceInspect = useCallback(
    (space: Pick<VerifiedSpaceSearchResult, 'id' | 'name'>) => {
      setAuthPrompt({
        title: 'Log in to inspect seats',
        description: `Sign in to view ${space.name}'s seat map and hold a seat.`,
        returnUrl: `/spaces/${space.id}`,
      })
    },
    [],
  )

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

  const applyNextQuery = useCallback(
    (nextQuery: DiscoverySearchQuery) => {
      setInitialTargetActive(false)
      setQuery(nextQuery)
      const qs = buildDiscoveryQueryString(nextQuery)
      onQueryChange?.(nextQuery, qs)
      navigateRef.current?.(qs)
    },
    [onQueryChange],
  )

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
      q: undefined,
      lat,
      lng,
      radiusKm: 2,
    })
  }

  const handleClearLocation = () => {
    applyNextQuery({
      ...query,
      lat: undefined,
      lng: undefined,
      radiusKm: 10,
    })
  }

  const handleToggleTag = (tagId: string) => {
    applyNextQuery({
      ...query,
      tags: toggleCategoryTag(query.tags, tagId),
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

  const handleClearFiltersOnly = () => {
    applyNextQuery({
      ...query,
      tags: [],
      price: [],
      hours: [],
      unitType: [],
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

  const displayedSpaces = useMemo(() => {
    const filtered = filterSpacesClientSide(spaces, query)
    if (sortBy === 'default') {
      return filtered
    }
    if (sortBy === 'open_now' || sortBy === 'rating') {
      return sortSpacesClientSide(filtered, sortBy)
    }

    const [refLat, refLng] = resolveDiscoveryMapCenter(query).center

    return [...filtered].sort((a, b) => {
      const aDist =
        a.distance_km ??
        (a.latitude !== null && a.longitude !== null
          ? haversineDistance(refLat, refLng, a.latitude, a.longitude)
          : Number.POSITIVE_INFINITY)
      const bDist =
        b.distance_km ??
        (b.latitude !== null && b.longitude !== null
          ? haversineDistance(refLat, refLng, b.latitude, b.longitude)
          : Number.POSITIVE_INFINITY)
      return aDist - bDist
    })
  }, [spaces, query, sortBy])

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

  const activeFilterChips = useMemo(() => {
    const tagLabelMap = new Map<string, string>()
    for (const group of CURATED_TAG_GROUPS) {
      for (const opt of group.options) {
        tagLabelMap.set(opt.id, opt.shortLabel)
      }
    }
    const priceLabelMap = new Map(PRICE_TIER_FILTER_OPTIONS.map((o) => [o.id, o.label]))
    const hoursLabelMap = new Map(HOURS_FILTER_OPTIONS.map((o) => [o.id, o.label]))
    const unitLabelMap = new Map(UNIT_TYPE_FILTER_OPTIONS.map((o) => [o.id, o.label]))

    const chips: Array<
      | { key: string; kind: 'tag'; value: string; label: string }
      | { key: string; kind: 'price'; value: PriceTier; label: string }
      | { key: string; kind: 'hours'; value: HoursFilter; label: string }
      | { key: string; kind: 'unit'; value: UnitTypeFilter; label: string }
    > = []
    for (const tagId of query.tags) {
      chips.push({
        key: `tag-${tagId}`,
        kind: 'tag',
        value: tagId,
        label: tagLabelMap.get(tagId) ?? tagId,
      })
    }
    for (const tier of query.price) {
      chips.push({
        key: `price-${tier}`,
        kind: 'price',
        value: tier,
        label: priceLabelMap.get(tier) ?? tier,
      })
    }
    for (const hour of query.hours) {
      chips.push({
        key: `hours-${hour}`,
        kind: 'hours',
        value: hour,
        label: hoursLabelMap.get(hour) ?? hour,
      })
    }
    for (const unit of query.unitType) {
      chips.push({
        key: `unit-${unit}`,
        kind: 'unit',
        value: unit,
        label: unitLabelMap.get(unit) ?? unit,
      })
    }
    return chips
  }, [query.tags, query.price, query.hours, query.unitType])

  const handleSelectSpace = useCallback((id: string) => {
    setInitialTargetActive(false)
    setActiveSpaceId(id)
  }, [])

  const handleSelectSpaceFromCard = useCallback((id: string) => {
    setActiveSpaceId(id)
    setMapFocus((prev) => nextMapFocus(prev, id))
    setMobileView('map')
  }, [])

  const handleHoverSpace = useCallback((id: string | null) => {
    setHoveredSpaceId(id)
  }, [])

  const toggleMobileView = () => {
    setMobileView((prev) => (prev === 'list' ? 'map' : 'list'))
  }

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

      {/* 12-column split workspace: controls + list left (5 cols), map right (7 cols, full height) */}
      <div className="wq-disc__split">
        <div className="wq-disc__controls">
          <SearchBar
            query={query.q ?? ''}
            lat={query.lat}
            lng={query.lng}
            onSearchChange={handleSearchChange}
            onLocationSelect={handleLocationSelect}
            onClearLocation={handleClearLocation}
            canUseLocation
          />

          <div className="wq-disc__desktop-filters">
            <FilterPanel
              filters={activeFilters}
              resultCount={displayedSpaces.length}
              onToggleTag={handleToggleTag}
              onTogglePrice={handleTogglePrice}
              onToggleHours={handleToggleHours}
              onToggleUnitType={handleToggleUnitType}
              onClearAll={handleClearFiltersOnly}
            />
            <button
              type="button"
              aria-pressed={query.hours.includes('open_now')}
              data-testid="quick-filter-open-now"
              onClick={() => handleToggleHours('open_now')}
              className="wq-search__quick-chip"
            >
              Open now
            </button>
          </div>

          <FilterDrawer
            filters={activeFilters}
            resultCount={displayedSpaces.length}
            onToggleTag={handleToggleTag}
            onTogglePrice={handleTogglePrice}
            onToggleHours={handleToggleHours}
            onToggleUnitType={handleToggleUnitType}
            onClearAll={handleClearFiltersOnly}
          />

          {activeFilterChips.length > 0 && (
            <div
              role="region"
              aria-label="Active filters"
              data-testid="active-filter-chips"
              className="wq-active-filters"
            >
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => {
                    if (chip.kind === 'tag') {
                      handleToggleTag(chip.value)
                    } else if (chip.kind === 'price') {
                      handleTogglePrice(chip.value)
                    } else if (chip.kind === 'hours') {
                      handleToggleHours(chip.value)
                    } else {
                      handleToggleUnitType(chip.value)
                    }
                  }}
                  aria-label={`Remove ${chip.label} filter`}
                  className="wq-active-filter-chip"
                >
                  <span>{chip.label}</span>
                  <X className="size-3.5 shrink-0" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={handleClearFiltersOnly}
                className="wq-active-filter-clear"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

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
            activeTagIds={query.tags}
            onSelectSpace={handleSelectSpaceFromCard}
            onHoverSpace={handleHoverSpace}
            onClearFilters={handleClearAllFilters}
            canInspectSeats={canInspectSeats}
            onRequireAuth={promptForSpaceInspect}
            headerAction={
              <div className="wq-sort">
                <label htmlFor="wq-sort-select" className="sr-only">
                  Sort spaces
                </label>
                <div className="wq-sort__field">
                  <ArrowUpDown className="wq-sort__icon" aria-hidden="true" />
                  <select
                    id="wq-sort-select"
                    data-testid="discovery-sort-select"
                    value={sortBy}
                    onChange={(event) =>
                      setSortBy(event.target.value as DiscoverySortOption)
                    }
                    className="wq-sort__select"
                  >
                    <option value="default">Relevance</option>
                    <option value="open_now">Open now</option>
                    <option value="rating">Top rated</option>
                    <option value="nearest">Nearest</option>
                  </select>
                  <ChevronDown className="wq-sort__chevron" aria-hidden="true" />
                </div>
              </div>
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
              canInspectSeats={canInspectSeats}
              onRequireAuth={promptForSpaceInspect}
              focusRequest={mapFocus}
              unverifiedPin={unverifiedFocusSpace}
              center={mapCenter}
              zoom={mapZoom}
            />
          </div>
        </div>
      </div>

      {mobileToggleControl}

      {(() => {
        const authModal = (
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
                  ref={authModalRef}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="wq-auth-modal-title"
                  data-testid="discovery-login-prompt"
                  className="wq-auth-modal"
                  initial={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.95, y: 16 }
                  }
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.96, y: 10 }
                  }
                  transition={
                    shouldReduceMotion
                      ? { duration: 0.12 }
                      : { type: 'spring', stiffness: 380, damping: 28 }
                  }
                >
                  <div className="wq-auth-modal__head">
                    <h2 id="wq-auth-modal-title" className="wq-auth-modal__title">
                      {authPrompt.title}
                    </h2>
                    <button
                      type="button"
                      aria-label="Close login prompt"
                      onClick={() => setAuthPrompt(null)}
                      className="wq-auth-modal__close"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </div>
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
        )
        return isClient ? createPortal(authModal, document.body) : authModal
      })()}
    </div>
  )
}
