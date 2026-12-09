'use client'

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { ArrowRight, Clock, Moon, Plug, Search, VolumeX, Wifi, X } from 'lucide-react'

import {
  SmartSearchPanel,
  clearSearchHistory,
  readSearchHistory,
  removeSearchHistoryTerm,
  saveSearchHistoryTerm,
} from '@/components/search/smart-search-panel'
import { buildSeekerSpaceSuggestions } from '@/components/search/space-suggestions'
import type { VerifiedSpaceSearchResult } from '@/lib/data/spaces'

import { MotionLink } from './bento-motion'

const SEEKER_HISTORY_KEY = 'worq:seeker-search-history'

const INTENT_PRESETS = [
  {
    label: 'Open now',
    href: '/spaces?hours=open_now',
    icon: Clock,
  },
  {
    label: 'Quiet zone',
    href: '/spaces?tags=noise_quiet',
    icon: VolumeX,
  },
  {
    label: 'Fast Wi-Fi',
    href: '/spaces?tags=wifi_fast',
    icon: Wifi,
  },
  {
    label: 'Power outlets',
    href: '/spaces?tags=outlets_all',
    icon: Plug,
  },
  {
    label: 'Late night',
    href: '/spaces?hours=open_late',
    icon: Moon,
  },
] as const

export interface FindSpaceCardProps {
  /** Verified Metro Cebu Spaces preloaded on /seeker for instant 3-level Smart Search. */
  spaces?: ReadonlyArray<VerifiedSpaceSearchResult>
}

/**
 * Intent-first Quick-Launch Bar on /seeker (STORY-04, FR-1.1, STORY-17).
 * Rendered in the Hero Left Bento tile while the Seeker has no active hold.
 * Pairs a working GET search bar with a 3-level Smart Search dropdown (live Space
 * & campus matches -> Quick Preview -> nested amenities & details) plus preset chips.
 */
export function FindSpaceCard({ spaces = [] }: FindSpaceCardProps) {
  const [query, setQuery] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [history, setHistory] = useState<string[]>([])
  const capsuleRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setHistory(readSearchHistory(SEEKER_HISTORY_KEY))
    })
    return () => window.cancelAnimationFrame(id)
  }, [])

  const smartResults = useMemo(
    () => buildSeekerSpaceSuggestions(spaces, query),
    [spaces, query],
  )

  const featuredSpaces = useMemo(
    () => buildSeekerSpaceSuggestions(spaces, '', { limit: 5 }).items,
    [spaces],
  )

  const activeList = query.trim() ? smartResults.items : featuredSpaces

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setDropdownOpen(true)
      if (activeList.length > 0) {
        setActiveIndex((prev) => (prev < 0 ? 0 : (prev + 1) % activeList.length))
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setDropdownOpen(true)
      if (activeList.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? activeList.length - 1 : prev - 1))
      }
    } else if (event.key === 'Escape') {
      setDropdownOpen(false)
      setActiveIndex(-1)
    }
  }

  return (
    <section aria-labelledby="find-space-heading" className="card wq-bento-launch">
      <div className="wq-bento-head">
        <h2 id="find-space-heading" className="wq-bento-title">
          Where are you working today?
        </h2>

        <Link href="/spaces" className="wq-sk-inline-link whitespace-normal">
          <span>Find a Space</span>
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </div>

      <form
        action="/spaces"
        method="get"
        role="search"
        aria-label="Search Spaces from dashboard"
        className="wq-bento-search"
        onSubmit={() => {
          if (query.trim()) {
            setHistory(saveSearchHistoryTerm(SEEKER_HISTORY_KEY, query))
          }
          setDropdownOpen(false)
        }}
      >
        <label htmlFor="seeker-dashboard-search" className="sr-only">
          Area, district, or Space name
        </label>
        <div
          ref={capsuleRef}
          className="wq-bento-search__capsule"
          data-testid="seeker-smart-search-wrap"
        >
          <div className="wq-bento-search__input-wrap">
            <Search aria-hidden="true" className="wq-sk-search-icon" />
            <input
              id="seeker-dashboard-search"
              name="q"
              type="search"
              value={query}
              onFocus={() => setDropdownOpen(true)}
              onChange={(event) => {
                setQuery(event.target.value)
                setActiveIndex(-1)
                setDropdownOpen(true)
              }}
              onKeyDown={handleKeyDown}
              autoComplete="off"
              maxLength={100}
              placeholder="Search area, campus, amenity, or Space…"
              className="wq-sk-search-input"
            />
            {query.length > 0 ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery('')
                  setActiveIndex(-1)
                }}
                className="inline-grid size-9 shrink-0 place-items-center rounded-[8px] text-[#3c4d41] transition-colors hover:bg-[#eff4e8] hover:text-[#173c2d]"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            ) : null}
          </div>
          <button
            type="submit"
            className="wq-sk-btn wq-sk-btn--primary shrink-0 whitespace-normal max-sm:w-full"
          >
            <span>Find a seat</span>
            <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
          </button>
        </div>

        <SmartSearchPanel
          open={dropdownOpen && spaces.length > 0}
          query={query}
          anchorRef={capsuleRef}
          suggestions={smartResults.items}
          featuredSuggestions={featuredSpaces}
          featuredHeading="Open Spaces right now · Quick preview"
          totalMatchCount={smartResults.totalMatches}
          history={history}
          onSelectHistory={(term) => {
            setQuery(term)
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
          onClearQuery={() => {
            setQuery('')
            setActiveIndex(-1)
          }}
          onClose={() => {
            setDropdownOpen(false)
            setActiveIndex(-1)
          }}
          activeIndex={activeIndex}
          onActiveIndexChange={setActiveIndex}
          align="left"
          emptyHint="Try a Space name (e.g. Hub), district (IT Park), campus (USC, CIT), or amenity (Wi-Fi, quiet, 24h)."
          testId="seeker-smart-search"
        />
      </form>

      <div className="wq-bento-intents__list" aria-label="Quick filter presets">
        {INTENT_PRESETS.map((preset) => {
          const Icon = preset.icon
          return (
            <MotionLink
              key={preset.href}
              href={preset.href}
              lift={-2}
              className="wq-intent-chip"
            >
              <Icon aria-hidden="true" className="size-4 shrink-0 text-[#215c3f]" />
              <span>{preset.label}</span>
            </MotionLink>
          )
        })}
      </div>
    </section>
  )
}
