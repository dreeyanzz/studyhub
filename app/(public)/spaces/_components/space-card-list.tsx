'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, SearchX } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { SpaceCard } from '@/components/discovery/space-card'
import type { VerifiedSpaceSearchResult } from '@/lib/data/spaces'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 12

const feedVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
    },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.14 },
  },
}

const cardVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring' as const, stiffness: 360, damping: 28 },
  },
}

interface SpaceCardListProps {
  spaces: VerifiedSpaceSearchResult[]
  activeSpaceId: string | null
  hoveredSpaceId: string | null
  activeTagIds?: string[]
  onSelectSpace: (id: string) => void
  onHoverSpace: (id: string | null) => void
  onClearFilters?: () => void
  canInspectSeats?: boolean
  onRequireAuth?: (space: Pick<VerifiedSpaceSearchResult, 'id' | 'name'>) => void
  headerAction?: ReactNode
  className?: string
}

/**
 * SpaceCardList renders a cleanly paginated list of verified Spaces (STORY-08, FR-1.1, D-003).
 * Uses staggered Framer Motion spring transitions when paging or filtering.
 */
export function SpaceCardList({
  spaces,
  activeSpaceId,
  hoveredSpaceId,
  activeTagIds,
  onSelectSpace,
  onHoverSpace,
  onClearFilters,
  canInspectSeats = true,
  onRequireAuth,
  headerAction,
  className,
}: SpaceCardListProps) {
  const shouldReduceMotion = useReducedMotion()
  const itemRefs = useRef<Map<string, HTMLElement>>(new Map())
  const listRef = useRef<HTMLDivElement>(null)
  const pendingScrollTopRef = useRef(false)
  const [page, setPage] = useState(0)
  const [prevActiveSpaceId, setPrevActiveSpaceId] = useState(activeSpaceId)
  const spacesSignature = useMemo(() => spaces.map((s) => s.id).join(','), [spaces])
  const [prevSpacesSignature, setPrevSpacesSignature] = useState(spacesSignature)

  const totalPages = Math.max(1, Math.ceil(spaces.length / PAGE_SIZE))

  // Reset to page 1 when the filtered or sorted result list changes.
  if (spacesSignature !== prevSpacesSignature) {
    setPrevSpacesSignature(spacesSignature)
    if (page !== 0) {
      setPage(0)
    }
  }

  // Jump to a Space's page only when activeSpaceId changes (e.g. clicking a pin on the map),
  // so subsequent Previous/Next clicks can paginate freely even while a card is selected.
  if (activeSpaceId !== prevActiveSpaceId) {
    setPrevActiveSpaceId(activeSpaceId)
    if (activeSpaceId) {
      const idx = spaces.findIndex((s) => s.id === activeSpaceId)
      if (idx >= 0) {
        setPage(Math.floor(idx / PAGE_SIZE))
      }
    }
  }

  const currentPage = Math.min(page, totalPages - 1)

  const pageSpaces = useMemo(
    () => spaces.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE),
    [spaces, currentPage],
  )

  const pageKey = `${currentPage}-${pageSpaces.map((s) => s.id).join(',')}`

  const handleResetFilters = () => {
    setPage(0)
    onClearFilters?.()
    listRef.current?.focus()
  }

  const goToPage = (nextPage: number, fromBottomPager = false) => {
    pendingScrollTopRef.current = true
    setPage(nextPage)
    if (fromBottomPager) {
      listRef.current?.focus({ preventScroll: true })
    }
  }

  useEffect(() => {
    if (!pendingScrollTopRef.current) return
    pendingScrollTopRef.current = false

    const scrollTop = () => {
      const scrollPane = listRef.current?.closest<HTMLElement>('.wq-disc__pane--list')
      if (scrollPane && scrollPane.scrollHeight > scrollPane.clientHeight) {
        scrollPane.scrollTo({
          top: 0,
          behavior: shouldReduceMotion ? 'auto' : 'smooth',
        })
      } else {
        listRef.current?.scrollIntoView({
          behavior: shouldReduceMotion ? 'auto' : 'smooth',
          block: 'start',
        })
      }
    }

    const frameId = window.requestAnimationFrame(scrollTop)
    return () => window.cancelAnimationFrame(frameId)
  }, [currentPage, shouldReduceMotion])

  useEffect(() => {
    if (activeSpaceId) {
      const el = itemRefs.current.get(activeSpaceId)
      if (el) {
        el.scrollIntoView({
          behavior: shouldReduceMotion ? 'auto' : 'smooth',
          block: 'nearest',
        })
      }
    }
  }, [activeSpaceId, currentPage, shouldReduceMotion])

  return (
    <div
      ref={listRef}
      tabIndex={-1}
      className={cn('wq-list', className)}
      data-testid="space-card-list"
    >
      <div aria-live="polite" className="sr-only">
        {spaces.length} study {spaces.length === 1 ? 'Space' : 'Spaces'} found
        {totalPages > 1 ? `, page ${currentPage + 1} of ${totalPages}` : ''}
      </div>

      {spaces.length === 0 ? (
        <motion.div
          data-testid="seeker-search-no-results"
          className="wq-list__empty"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        >
          <div className="wq-list__empty-icon">
            <SearchX className="size-6" aria-hidden="true" />
          </div>
          {/* The copy is STORY-08 design §4's (seeker-search-no-results); e2e/seeker-journey.spec.ts
              reads it. */}
          <h2 className="wq-list__empty-title">
            No study spaces found matching your criteria.
          </h2>
          <p className="wq-list__empty-body">
            Try expanding your search area or clearing some filters.
          </p>
          <div className="wq-list__empty-act">
            {onClearFilters ? (
              <motion.button
                type="button"
                onClick={handleResetFilters}
                data-testid="reset-all-filters-button"
                className="btn btn--secondary"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
              >
                Reset all filters
              </motion.button>
            ) : (
              <Link
                href="/spaces"
                data-testid="reset-all-filters-button"
                className="btn btn--secondary"
              >
                Reset all filters
              </Link>
            )}
          </div>
        </motion.div>
      ) : (
        <>
          <div className="wq-list__head">
            <p className="wq-list__count">
              Showing{' '}
              <strong>
                {currentPage * PAGE_SIZE + 1}–
                {Math.min((currentPage + 1) * PAGE_SIZE, spaces.length)}
              </strong>{' '}
              of <strong>{spaces.length}</strong>
            </p>
            <div className="wq-list__head-right">
              {headerAction}
              {totalPages > 1 && (
                <nav aria-label="Space results pagination" className="wq-list__pager">
                  <motion.button
                    type="button"
                    disabled={currentPage <= 0}
                    onClick={() => goToPage(Math.max(0, currentPage - 1))}
                    aria-label="Previous page"
                    className="wq-list__pager-btn"
                    whileHover={
                      shouldReduceMotion || currentPage <= 0 ? undefined : { scale: 1.05 }
                    }
                    whileTap={
                      shouldReduceMotion || currentPage <= 0 ? undefined : { scale: 0.92 }
                    }
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                  </motion.button>
                  <span className="wq-list__pager-meta">
                    {currentPage + 1} / {totalPages}
                  </span>
                  <motion.button
                    type="button"
                    disabled={currentPage >= totalPages - 1}
                    onClick={() => goToPage(Math.min(totalPages - 1, currentPage + 1))}
                    aria-label="Next page"
                    className="wq-list__pager-btn"
                    whileHover={
                      shouldReduceMotion || currentPage >= totalPages - 1
                        ? undefined
                        : { scale: 1.05 }
                    }
                    whileTap={
                      shouldReduceMotion || currentPage >= totalPages - 1
                        ? undefined
                        : { scale: 0.92 }
                    }
                  >
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </motion.button>
                </nav>
              )}
            </div>
          </div>

          <motion.ul
            key={pageKey}
            className="wq-list__feed"
            variants={shouldReduceMotion ? undefined : feedVariants}
            initial={shouldReduceMotion ? false : 'hidden'}
            animate="visible"
          >
            {pageSpaces.map((space) => (
              <motion.li
                key={space.id}
                variants={shouldReduceMotion ? undefined : cardVariants}
                className="wq-list__item"
                ref={(node) => {
                  if (node) {
                    itemRefs.current.set(space.id, node)
                  } else {
                    itemRefs.current.delete(space.id)
                  }
                }}
              >
                <SpaceCard
                  space={space}
                  isActive={space.id === activeSpaceId}
                  isHovered={space.id === hoveredSpaceId}
                  activeTagIds={activeTagIds}
                  canInspectSeats={canInspectSeats}
                  onRequireAuth={onRequireAuth}
                  onSelect={onSelectSpace}
                  onHover={onHoverSpace}
                />
              </motion.li>
            ))}
          </motion.ul>

          {totalPages > 1 && (
            <div className="wq-list__foot-pager">
              <nav
                aria-label="Bottom Space results pagination"
                className="wq-list__pager"
              >
                <button
                  type="button"
                  disabled={currentPage <= 0}
                  onClick={() => goToPage(Math.max(0, currentPage - 1), true)}
                  aria-label="Previous page"
                  className="wq-list__pager-btn"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
                <span className="wq-list__pager-meta">
                  Page {currentPage + 1} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages - 1}
                  onClick={() =>
                    goToPage(Math.min(totalPages - 1, currentPage + 1), true)
                  }
                  aria-label="Next page"
                  className="wq-list__pager-btn"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </nav>
            </div>
          )}
        </>
      )}
    </div>
  )
}
