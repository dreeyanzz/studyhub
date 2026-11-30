'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  MapPin,
  ShieldCheck,
} from 'lucide-react'

import { PriceTierBadge } from '@/components/discovery/price-tier-badge'
import { ReviewRating } from '@/components/review/review-rating'
import { Button } from '@/components/ui/button'
import type { VerifiedSpaceSearchResult } from '@/lib/data/spaces'
import { computeOperatingStatus, formatOpeningHours } from '@/lib/space/format'
import { cn } from '@/lib/utils'

interface FeaturedSpacesCardProps {
  spaces: VerifiedSpaceSearchResult[]
  totalCount: number
  openNowCount: number
}

const PAGE_SIZE = 3

/**
 * Full-width Verified Study Hub Grid on the Seeker Dashboard:
 * Displays a compact slice of spaces with a clickable right-arrow button
 * to page through more verified spaces instead of showing all cards at once.
 */
export function FeaturedSpacesCard({
  spaces,
  totalCount,
  openNowCount,
}: FeaturedSpacesCardProps) {
  const [pageIndex, setPageIndex] = useState(0)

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
    setPageIndex((prev) => (prev + 1) % totalPages)
  }

  const handlePrev = () => {
    setPageIndex((prev) => (prev - 1 + totalPages) % totalPages)
  }

  return (
    <section
      aria-labelledby="featured-spaces-heading"
      className="space-y-5 rounded-3xl border border-border/80 bg-card p-4 shadow-card sm:p-7"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border/70 pb-4">
        <div className="min-w-0 space-y-1.5">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-0.5 text-xs font-semibold text-accent-foreground">
            <ShieldCheck aria-hidden="true" className="size-3.5 text-primary" />
            <span>Administrator-Verified Hubs</span>
          </p>
          <h2
            id="featured-spaces-heading"
            className="font-heading text-2xl font-bold tracking-[-0.025em] wrap-anywhere text-foreground sm:text-3xl"
          >
            Explore Verified Spaces
          </h2>
          <p className="text-sm text-muted-foreground">
            {totalCount === 0
              ? 'Administrator-verified study Spaces will appear here as soon as they publish.'
              : `${openNowCount} of ${totalCount} verified ${totalCount === 1 ? 'Space is' : 'Spaces are'} open right now across Metro Cebu — inspect open seats and hold instantly.`}
          </p>
        </div>

        <Link
          href="/spaces"
          className="inline-flex h-auto min-h-12 max-w-full min-w-12 shrink items-center gap-2 rounded-xl border border-primary/25 bg-secondary px-4 py-2 text-sm font-semibold whitespace-normal text-foreground transition-colors hover:border-primary/50 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <span>Open full map</span>
          <ArrowRight aria-hidden="true" className="size-4 text-primary" />
        </Link>
      </div>

      {spaces.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface-subtle/75 px-6 py-10 text-center">
          <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
            <Compass aria-hidden="true" className="size-5" />
          </div>
          <p className="font-heading text-lg font-semibold text-foreground">
            No verified Spaces on the map yet
          </p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Check the discovery map anytime to see newly verified cafés and study halls.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative flex items-center gap-3">
            {hasMultiplePages && safePage > 0 && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handlePrev}
                aria-label="Previous verified spaces"
                className="hidden size-12 shrink-0 rounded-full border-border bg-card text-foreground shadow-sm transition-colors hover:border-primary/50 hover:bg-secondary md:inline-flex"
              >
                <ChevronLeft aria-hidden="true" className="size-5 text-primary" />
              </Button>
            )}

            <div
              className={cn(
                'grid min-w-0 flex-1 grid-cols-1 gap-5',
                isTwo && 'md:grid-cols-2',
                !isSingle && !isTwo && 'md:grid-cols-2 xl:grid-cols-3',
              )}
            >
              {visibleSpaces.map((space) => {
                const status = computeOperatingStatus(space.opens_at, space.closes_at)
                const hoursLabel = formatOpeningHours(space.opens_at, space.closes_at)
                const visibleTags = space.curated_tags.slice(0, 3)
                const extraTagCount = Math.max(
                  0,
                  space.curated_tags.length - visibleTags.length,
                )

                return (
                  <article
                    key={space.id}
                    className={cn(
                      'group min-w-0 overflow-hidden rounded-3xl border border-border/80 bg-surface-subtle/50 wrap-anywhere transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:bg-card hover:shadow-card-hover',
                      isSingle
                        ? 'grid grid-cols-1 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'
                        : 'flex flex-col justify-between',
                    )}
                  >
                    {/* Cover image or bespoke emerald-brass visual */}
                    <div
                      className={cn(
                        'relative w-full overflow-hidden bg-forest-deep',
                        isSingle ? 'min-h-56 md:h-full' : 'h-40',
                      )}
                    >
                      {space.cover_photo_url ? (
                        <>
                          <Image
                            src={space.cover_photo_url}
                            alt=""
                            fill
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-forest-deep/75 via-forest-deep/20 to-forest-deep/35"
                          />
                        </>
                      ) : (
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-[radial-gradient(circle_at_88%_16%,rgba(231,203,131,0.32),transparent_48%),radial-gradient(circle_at_14%_86%,rgba(46,117,82,0.48),transparent_55%),linear-gradient(135deg,var(--primary)_0%,var(--forest-mid)_58%,var(--forest-deep)_100%)]"
                        />
                      )}

                      <div className="relative flex flex-wrap items-start justify-between gap-2 p-3.5">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/95 px-2.5 py-0.5 text-[11px] font-bold shadow-2xs backdrop-blur-md',
                            status.isOpen ? 'text-foreground' : 'text-muted-foreground',
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              'size-1.5 shrink-0 rounded-full',
                              status.isOpen ? 'bg-primary' : 'bg-muted-foreground',
                            )}
                          />
                          <span>{status.isOpen ? 'Open now' : 'Closed'}</span>
                        </span>
                        <PriceTierBadge
                          tier={space.price_tier}
                          showSymbol
                          className="shadow-2xs"
                        />
                      </div>
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between bg-card">
                      {/* Card Content */}
                      <div className="space-y-3 p-4.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h3 className="min-w-0 font-heading text-lg leading-snug font-bold tracking-[-0.02em] break-words text-foreground group-hover:text-primary">
                            {space.name}
                          </h3>
                          <ReviewRating
                            average={space.avg_overall}
                            count={space.review_count}
                            className="max-w-full flex-wrap rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-xs text-foreground"
                          />
                        </div>

                        <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
                          <MapPin
                            aria-hidden="true"
                            className="mt-0.5 size-3.5 shrink-0 text-primary"
                          />
                          <span className="min-w-0 break-words">{space.address}</span>
                        </p>

                        <p className="flex flex-wrap items-center gap-1.5 font-mono text-xs font-medium text-foreground/85">
                          <Clock
                            aria-hidden="true"
                            className="size-3.5 shrink-0 text-primary"
                          />
                          <span>{hoursLabel}</span>
                        </p>

                        {visibleTags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {visibleTags.map((tag) => (
                              <span
                                key={tag.id}
                                className="inline-flex items-center rounded-full border border-primary/15 bg-accent/85 px-2.5 py-0.5 text-[11px] font-semibold text-accent-foreground"
                              >
                                {tag.label}
                              </span>
                            ))}
                            {extraTagCount > 0 && (
                              <span className="inline-flex items-center rounded-full border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                                +{extraTagCount}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Action Footer */}
                      <div className="border-t border-border/70 bg-surface-subtle/50 px-4.5 py-3">
                        <Link
                          href={`/spaces/${space.id}`}
                          className="inline-flex min-h-12 w-full min-w-12 items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-primary to-forest-mid px-4 py-2 text-xs font-bold whitespace-normal text-white shadow-2xs transition-colors hover:from-primary-hover hover:to-forest-deep focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                        >
                          <span>Inspect seat map &amp; book</span>
                          <ArrowRight
                            aria-hidden="true"
                            className="size-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                          />
                        </Link>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>

            {hasMultiplePages && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleNext}
                aria-label="View more verified spaces"
                title="View more verified spaces"
                className="hidden size-12 shrink-0 rounded-full border-primary/30 bg-secondary text-foreground shadow-sm transition-colors hover:border-primary hover:bg-primary hover:text-white md:inline-flex"
              >
                <ChevronRight aria-hidden="true" className="size-5" />
              </Button>
            )}
          </div>

          {hasMultiplePages && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="font-mono text-xs text-muted-foreground">
                Showing {safePage * PAGE_SIZE + 1}–
                {Math.min((safePage + 1) * PAGE_SIZE, spaces.length)} of {spaces.length}{' '}
                featured spaces
              </p>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {Array.from({ length: totalPages }).map((_, idx) => (
                    <span
                      key={idx}
                      className={cn(
                        'h-1.5 rounded-full transition-all',
                        idx === safePage ? 'w-5 bg-primary' : 'w-1.5 bg-border',
                      )}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1.5 md:hidden">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handlePrev}
                    aria-label="Previous verified spaces"
                    className="size-10 rounded-full"
                  >
                    <ChevronLeft aria-hidden="true" className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleNext}
                    aria-label="View more verified spaces"
                    className="size-10 rounded-full"
                  >
                    <ChevronRight aria-hidden="true" className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
