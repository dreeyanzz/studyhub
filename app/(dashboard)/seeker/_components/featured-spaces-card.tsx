'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, ChevronLeft, ChevronRight, Compass, MapPin } from 'lucide-react'

import { PriceTierBadge } from '@/components/discovery/price-tier-badge'
import { ReviewRating } from '@/components/review/review-rating'
import type { VerifiedSpaceSearchResult } from '@/lib/data/spaces'
import { spaceFallbackArt } from '@/lib/space/fallback-art'
import { computeOperatingStatus, formatOpeningHours } from '@/lib/space/format'
import { cn } from '@/lib/utils'

import { BENTO_SPRING, INTERACTIVE_SPRING, MotionLink } from './bento-motion'

interface FeaturedSpacesCardProps {
  spaces: VerifiedSpaceSearchResult[]
  totalCount: number
  openNowCount: number
}

const PAGE_SIZE = 3

/**
 * Verified Spaces grid on the Seeker Dashboard (STORY-04, STORY-17):
 * Minimal photo-first cards directly on the #f8f9f3 ground — title, rating, price tier,
 * address, open/hours status, and a clean "View seat map" link.
 */
export function FeaturedSpacesCard({
  spaces,
  totalCount,
  openNowCount,
}: FeaturedSpacesCardProps) {
  const shouldReduce = useReducedMotion()
  const [pageIndex, setPageIndex] = useState(0)
  const [direction, setDirection] = useState<1 | -1>(1)

  const totalPages = Math.max(1, Math.ceil(spaces.length / PAGE_SIZE))
  const safePage = Math.min(pageIndex, totalPages - 1)
  const visibleSpaces = spaces.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE,
  )

  const isSingle = visibleSpaces.length === 1
  const isTwo = visibleSpaces.length === 2
  const hasMultiplePages = totalPages > 1

  const handleNext = () => {
    setDirection(1)
    setPageIndex((prev) => (prev + 1) % totalPages)
  }

  const handlePrev = () => {
    setDirection(-1)
    setPageIndex((prev) => (prev - 1 + totalPages) % totalPages)
  }

  const startNum = safePage * PAGE_SIZE + 1
  const endNum = Math.min((safePage + 1) * PAGE_SIZE, spaces.length)

  return (
    <section aria-labelledby="featured-spaces-heading" className="wq-sk-spaces">
      <div className="wq-sk-section-head">
        <div className="min-w-0">
          <h2 id="featured-spaces-heading" className="wq-sk-section-title">
            Verified Spaces
          </h2>
          <p className="wq-sk-section-sub">
            {totalCount === 0
              ? 'Verified Spaces will appear here once approved.'
              : `${openNowCount} of ${totalCount} verified ${totalCount === 1 ? 'Space is' : 'Spaces are'} open now.`}
          </p>
        </div>

        <div className="wq-sk-section-controls">
          {hasMultiplePages && (
            <>
              <span className="wq-sk-pager-count">
                {startNum}–{endNum} of {spaces.length}
              </span>
              <motion.button
                type="button"
                onClick={handlePrev}
                aria-label="Previous verified Spaces"
                className="wq-sk-icon-btn"
                whileHover={shouldReduce ? undefined : { scale: 1.06 }}
                whileTap={shouldReduce ? undefined : { scale: 0.94 }}
                transition={INTERACTIVE_SPRING}
              >
                <ChevronLeft aria-hidden="true" className="size-5" />
              </motion.button>
              <motion.button
                type="button"
                onClick={handleNext}
                aria-label="Next verified Spaces"
                className="wq-sk-icon-btn"
                whileHover={shouldReduce ? undefined : { scale: 1.06 }}
                whileTap={shouldReduce ? undefined : { scale: 0.94 }}
                transition={INTERACTIVE_SPRING}
              >
                <ChevronRight aria-hidden="true" className="size-5" />
              </motion.button>
            </>
          )}

          <MotionLink href="/spaces" className="wq-sk-btn wq-sk-btn--outline">
            <span>Open full map</span>
            <ArrowRight aria-hidden="true" className="size-4 text-[#215c3f]" />
          </MotionLink>
        </div>
      </div>

      {spaces.length === 0 ? (
        <div className="wq-sk-empty">
          <div className="wq-sk-empty__icon">
            <Compass aria-hidden="true" className="size-5" />
          </div>
          <div className="space-y-1">
            <p className="m-0 font-heading text-lg font-semibold text-[#173c2d]">
              No verified Spaces on the map yet
            </p>
            <p className="m-0 max-w-sm text-[15px] text-[#3c4d41]">
              New Spaces appear here as soon as an Administrator verifies them.
            </p>
          </div>
        </div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={safePage}
            initial={shouldReduce ? false : { opacity: 0, x: direction * 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={shouldReduce ? undefined : { opacity: 0, x: direction * -16 }}
            transition={shouldReduce ? { duration: 0 } : BENTO_SPRING}
            className={cn(
              'wq-sk-space-grid',
              isSingle && 'wq-sk-space-grid--one',
              isTwo && 'wq-sk-space-grid--two',
            )}
          >
            {visibleSpaces.map((space) => {
              const status = computeOperatingStatus(space.opens_at, space.closes_at)
              const rawHours = formatOpeningHours(space.opens_at, space.closes_at)
              const hoursLabel = rawHours === 'Open 24 hours' ? '24 hours' : rawHours
              const fallback = !space.cover_photo_url
                ? spaceFallbackArt(
                    space,
                    space.curated_tags.map((tag) => tag.id),
                  )
                : null

              return (
                <motion.article
                  key={space.id}
                  whileHover={shouldReduce ? undefined : { y: -3 }}
                  transition={INTERACTIVE_SPRING}
                  className={cn(
                    'card wq-sk-space-card',
                    isSingle && 'wq-sk-space-card--single',
                  )}
                >
                  <div className="wq-sk-space-media">
                    {space.cover_photo_url ? (
                      <Image
                        src={space.cover_photo_url}
                        alt={`${space.name} study room`}
                        fill
                        sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                        className="wq-sk-space-img"
                      />
                    ) : fallback ? (
                      <div
                        aria-hidden="true"
                        className="wq-sk-space-fallback"
                        style={{
                          background: `radial-gradient(62% 72% at ${fallback.blobs[0].x}% ${fallback.blobs[0].y}%, ${fallback.blobs[0].color} 0%, transparent 72%), radial-gradient(56% 64% at ${fallback.blobs[1].x}% ${fallback.blobs[1].y}%, ${fallback.blobs[1].color} 0%, transparent 70%), linear-gradient(${fallback.angle}deg, ${fallback.palette.base} 0%, ${fallback.palette.blobs[1]} 100%)`,
                        }}
                      >
                        <span className="wq-sk-space-fallback__mark">
                          {fallback.initials}
                        </span>
                      </div>
                    ) : null}
                  </div>

                  <div className="wq-sk-space-body">
                    <div className="wq-sk-space-top">
                      <h3 className="wq-sk-space-name">{space.name}</h3>

                      <div className="wq-sk-space-meta">
                        <ReviewRating
                          average={space.avg_overall}
                          count={space.review_count}
                          className="text-sm text-[#173c2d]"
                        />
                        <PriceTierBadge tier={space.price_tier} showSymbol />
                      </div>

                      <p className="wq-sk-space-line">
                        <MapPin
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0 text-[#215c3f]"
                        />
                        <span className="min-w-0 wrap-anywhere">{space.address}</span>
                      </p>
                    </div>

                    <div className="wq-sk-space-foot">
                      <span
                        className="wq-sk-open-pill"
                        data-open={status.isOpen ? 'true' : 'false'}
                      >
                        <span className="wq-sk-open-pill__dot" aria-hidden="true" />
                        <span>
                          {status.isOpen ? 'Open' : 'Closed'} ·{' '}
                          <span className="wq-sk-space-hours">{hoursLabel}</span>
                        </span>
                      </span>

                      <Link href={`/spaces/${space.id}`} className="wq-sk-space-link">
                        <span>View seat map</span>
                        <ArrowRight
                          aria-hidden="true"
                          className="wq-sk-space-cta__arrow size-4 shrink-0"
                        />
                      </Link>
                    </div>
                  </div>
                </motion.article>
              )
            })}
          </motion.div>
        </AnimatePresence>
      )}
    </section>
  )
}
