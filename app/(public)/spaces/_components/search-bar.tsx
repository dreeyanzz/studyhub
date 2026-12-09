'use client'

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { LocateFixed, Loader2, MapPin, Search, X } from 'lucide-react'
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import {
  SmartSearchPanel,
  clearSearchHistory,
  readSearchHistory,
  removeSearchHistoryTerm,
  saveSearchHistoryTerm,
} from '@/components/search/smart-search-panel'
import { buildSeekerSpaceSuggestions } from '@/components/search/space-suggestions'
import type { VerifiedSpaceSearchResult } from '@/lib/data/spaces'
import { resolveCampusCoordinates } from '@/lib/geo/campuses'
import { cn } from '@/lib/utils'

const TAP_SPRING = { type: 'spring' as const, stiffness: 500, damping: 30 }
const SEEKER_HISTORY_KEY = 'worq:seeker-search-history'

export interface SearchBarProps {
  query: string
  lat?: number
  lng?: number
  onSearchChange: (q: string) => void
  onLocationSelect: (lat: number, lng: number) => void
  onClearLocation?: () => void
  canUseLocation?: boolean
  onRequireLocationAuth?: () => void
  /** Preloaded verified Spaces powering the 3-level Smart Search dropdown. */
  spaces?: ReadonlyArray<VerifiedSpaceSearchResult>
  /** Optional handler when a Space is picked from Smart Search (focuses map & list). */
  onSelectSpace?: (space: VerifiedSpaceSearchResult) => void
  /** Optional inline control rendered inside the search box (e.g. unified Filters trigger). */
  trailingSlot?: ReactNode
  className?: string
}

/**
 * SearchBar provides a single unified smart search box containing incremental 3-level
 * hover preview search, inline geolocation, optional inline Filters trigger, and Search
 * submit (STORY-08, FR-1.1, D-031, STORY-17).
 */
export function SearchBar({
  query,
  lat,
  lng,
  onSearchChange,
  onLocationSelect,
  onClearLocation,
  canUseLocation = true,
  onRequireLocationAuth,
  spaces = [],
  onSelectSpace,
  trailingSlot,
  className,
}: SearchBarProps) {
  const shouldReduceMotion = useReducedMotion()
  const [inputValue, setInputValue] = useState(query)
  const [isLocating, setIsLocating] = useState(false)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [history, setHistory] = useState<string[]>([])
  const comboRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setHistory(readSearchHistory(SEEKER_HISTORY_KEY))
    })
    return () => window.cancelAnimationFrame(id)
  }, [])

  const smartResults = useMemo(
    () =>
      buildSeekerSpaceSuggestions(spaces, inputValue, {
        onSelectSpace: (space) => {
          setInputValue(space.name)
          setHistory(saveSearchHistoryTerm(SEEKER_HISTORY_KEY, space.name))
          if (onSelectSpace) {
            onSelectSpace(space)
          } else {
            onSearchChange(space.name)
          }
        },
        onSelectCampus: (campusName) => {
          setInputValue(campusName)
          setHistory(saveSearchHistoryTerm(SEEKER_HISTORY_KEY, campusName))
          onSearchChange(campusName)
        },
      }),
    [spaces, inputValue, onSelectSpace, onSearchChange],
  )

  const featuredSpaces = useMemo(
    () =>
      buildSeekerSpaceSuggestions(spaces, '', {
        limit: 5,
        onSelectSpace: (space) => {
          setInputValue(space.name)
          setHistory(saveSearchHistoryTerm(SEEKER_HISTORY_KEY, space.name))
          if (onSelectSpace) {
            onSelectSpace(space)
          } else {
            onSearchChange(space.name)
          }
        },
      }).items,
    [spaces, onSelectSpace, onSearchChange],
  )

  const activeList = inputValue.trim() ? smartResults.items : featuredSpaces

  const hasUserLocation = lat !== undefined && lng !== undefined
  const matchedCampus = inputValue.trim()
    ? resolveCampusCoordinates(inputValue)
    : query.trim()
      ? resolveCampusCoordinates(query)
      : null

  const runSearch = () => {
    setGeoError(null)
    const trimmed = inputValue.trim()
    if (trimmed) {
      setHistory(saveSearchHistoryTerm(SEEKER_HISTORY_KEY, trimmed))
    }
    setDropdownOpen(false)
    onSearchChange(trimmed)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setDropdownOpen(true)
      if (activeList.length > 0) {
        setActiveIndex((prev) => (prev < 0 ? 0 : (prev + 1) % activeList.length))
      }
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setDropdownOpen(true)
      if (activeList.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? activeList.length - 1 : prev - 1))
      }
      return
    }
    if (e.key === 'Escape') {
      setDropdownOpen(false)
      setActiveIndex(-1)
      return
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      runSearch()
    }
  }

  const handleClearInput = () => {
    setInputValue('')
    setGeoError(null)
    setActiveIndex(-1)
    onSearchChange('')
  }

  const handleUseMyLocation = () => {
    setGeoError(null)
    setDropdownOpen(false)

    if (!canUseLocation && onRequireLocationAuth) {
      onRequireLocationAuth()
      return
    }

    if (hasUserLocation && onClearLocation) {
      onClearLocation()
      return
    }

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGeoError('Geolocation is not supported by your browser.')
      return
    }

    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false)
        const nextLat = Number(position.coords.latitude.toFixed(6))
        const nextLng = Number(position.coords.longitude.toFixed(6))
        onLocationSelect(nextLat, nextLng)
      },
      (err) => {
        setIsLocating(false)
        if (err.code === 1) {
          setGeoError(
            'Location permission denied. Search by campus or street name instead.',
          )
        } else {
          setGeoError('Unable to retrieve your current location. Please try again.')
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      },
    )
  }

  const feedbackKey = hasUserLocation
    ? 'location'
    : matchedCampus
      ? `campus-${matchedCampus.name}`
      : geoError
        ? `error-${geoError}`
        : null

  return (
    <div data-testid="discovery-search-bar" className={cn('wq-search', className)}>
      <label htmlFor="discovery-search-input" className="sr-only">
        Campus, street, or Space name
      </label>

      <div
        ref={comboRef}
        role="search"
        aria-label="Search study Spaces"
        className="wq-search__combo"
      >
        <Search className="wq-search__icon" aria-hidden="true" />
        <input
          id="discovery-search-input"
          data-testid="discovery-search-input"
          type="search"
          value={inputValue}
          onFocus={() => setDropdownOpen(true)}
          onChange={(e) => {
            setInputValue(e.target.value)
            setActiveIndex(-1)
            setDropdownOpen(true)
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          placeholder="Search campus, street, or Space…"
          maxLength={100}
          className="wq-search__input"
        />

        <AnimatePresence>
          {inputValue.length > 0 && (
            <motion.button
              key="clear-search"
              type="button"
              onClick={handleClearInput}
              data-testid="clear-search-button"
              aria-label="Clear search query"
              className="wq-search__clear"
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.14 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.9 }}
            >
              <X className="size-4" aria-hidden="true" />
            </motion.button>
          )}
        </AnimatePresence>

        <span className="wq-search__divider" aria-hidden="true" />

        <motion.button
          type="button"
          onClick={handleUseMyLocation}
          disabled={isLocating}
          aria-pressed={hasUserLocation}
          aria-label={hasUserLocation ? 'Clear near me filter' : 'Use my location'}
          title={hasUserLocation ? 'Clear near me filter' : 'Near me'}
          data-testid="use-my-location-button"
          className={cn(
            'wq-search__geo-inline',
            hasUserLocation && 'wq-search__geo-inline--active',
          )}
          whileHover={shouldReduceMotion ? undefined : { scale: 1.05 }}
          whileTap={shouldReduceMotion ? undefined : { scale: 0.93 }}
          transition={TAP_SPRING}
        >
          {isLocating ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <LocateFixed className="size-4 shrink-0" aria-hidden="true" />
          )}
        </motion.button>

        {trailingSlot && <div className="wq-search__inline-slot">{trailingSlot}</div>}

        <motion.button
          type="button"
          onClick={runSearch}
          data-testid="search-submit-button"
          className="btn btn--primary wq-search__submit"
          whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
          whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
          transition={TAP_SPRING}
        >
          Search
        </motion.button>
      </div>

      <SmartSearchPanel
        open={dropdownOpen && spaces.length > 0}
        query={inputValue}
        anchorRef={comboRef}
        suggestions={smartResults.items}
        featuredSuggestions={featuredSpaces}
        featuredHeading="Verified Spaces · Quick preview"
        totalMatchCount={smartResults.totalMatches}
        history={history}
        onSelectHistory={(term) => {
          setInputValue(term)
          setActiveIndex(-1)
          setDropdownOpen(true)
        }}
        onRemoveHistory={(term) =>
          setHistory(removeSearchHistoryTerm(SEEKER_HISTORY_KEY, term))
        }
        onClearHistory={() => setHistory(clearSearchHistory(SEEKER_HISTORY_KEY))}
        onSaveQuery={(term) =>
          setHistory(saveSearchHistoryTerm(SEEKER_HISTORY_KEY, term))
        }
        onClearQuery={handleClearInput}
        onClose={() => {
          setDropdownOpen(false)
          setActiveIndex(-1)
        }}
        activeIndex={activeIndex}
        onActiveIndexChange={setActiveIndex}
        align="left"
        emptyHint="Try a Space name (e.g. Hub), district (IT Park), campus (USC, CIT), or amenity (Wi-Fi, quiet, 24h)."
        testId="discovery-smart-search"
      />

      <AnimatePresence mode="wait">
        {feedbackKey && (
          <motion.div
            key={feedbackKey}
            aria-live="polite"
            className="wq-search__feedback"
            initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            {hasUserLocation && (
              <span data-testid="active-location-banner" className="wq-search__badge">
                <LocateFixed className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Showing Spaces near your location (2 km radius)</span>
              </span>
            )}
            {!hasUserLocation && matchedCampus && (
              <span data-testid="active-campus-banner" className="wq-search__badge">
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Campus match: {matchedCampus.name} (within {matchedCampus.radiusKm} km)
                </span>
              </span>
            )}
            {geoError && (
              <span
                role="status"
                data-testid="geolocation-error"
                className="wq-search__error"
              >
                {geoError}
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
