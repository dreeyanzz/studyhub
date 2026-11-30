'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Clock, MapPin, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { ReviewRating } from '@/components/review/review-rating'
import { PriceTierBadge } from './price-tier-badge'
import {
  ViewSpaceLinkContent,
  ViewSpaceTitlePendingIndicator,
} from './view-space-link-content'
import type { VerifiedSpaceSearchResult } from '@/lib/data/spaces'
import {
  getManilaMinutesFromDate,
  isSpaceOpen24h,
  isSpaceOpenNow,
} from '@/lib/data/spaces'
import { formatDescriptionSnippet } from '@/lib/space/format'
import { cn } from '@/lib/utils'

interface SpaceCardProps {
  space: VerifiedSpaceSearchResult
  isActive?: boolean
  isHovered?: boolean
  /** Optional override for deterministic rendering/tests; defaults to live Manila time. */
  isOpen?: boolean
  onHover?: (id: string | null) => void
  onSelect?: (id: string) => void
  className?: string
}

/**
 * True when a click on the card landed on the card itself rather than on one of its
 * links or buttons, which keep their own behaviour (FR-1.1).
 */
export function isCardBodyClick(target: EventTarget | null): boolean {
  if (!target || typeof (target as Element).closest !== 'function') return false
  return (target as Element).closest('a, button') === null
}

/**
 * Format time from "HH:mm:ss" or "HH:mm" to display string.
 */
function formatHours(opensAt: string, closesAt: string): string {
  if (isSpaceOpen24h(opensAt, closesAt)) {
    return 'Open 24 Hours'
  }
  const open = opensAt.slice(0, 5)
  const close = closesAt.slice(0, 5)
  return `${open} - ${close}`
}

/**
 * SpaceCard displays a study space in the synchronized discovery list view (STORY-08, FR-1.1, D-003).
 * Uses a luminous botanical bento card with frosted-glass pills, clear D-006 tag
 * hierarchy, and an airy footer with operating hours and emerald CTA.
 */
export function SpaceCard({
  space,
  isActive = false,
  isHovered = false,
  isOpen,
  onHover,
  onSelect,
  className,
}: SpaceCardProps) {
  const snippet = space.description ? formatDescriptionSnippet(space.description) : ''
  const hoursLabel = formatHours(space.opens_at, space.closes_at)
  const openNow =
    isOpen ??
    isSpaceOpenNow(space.opens_at, space.closes_at, getManilaMinutesFromDate(new Date()))

  const photos =
    space.photo_urls && space.photo_urls.length > 0
      ? space.photo_urls
      : space.cover_photo_url
        ? [space.cover_photo_url]
        : []

  const [localHovered, setLocalHovered] = useState(false)
  const [photoIndex, setPhotoIndex] = useState(0)
  const isShowingHover = localHovered || isHovered

  useEffect(() => {
    if (!isShowingHover || photos.length <= 1) {
      return
    }
    const timer = window.setInterval(() => {
      setPhotoIndex((prev) => (prev + 1) % photos.length)
    }, 1400)
    return () => window.clearInterval(timer)
  }, [isShowingHover, photos.length])

  const effectivePhotoIndex = isShowingHover ? photoIndex % Math.max(1, photos.length) : 0
  const activePhotoUrl = photos[effectivePhotoIndex] ?? photos[0] ?? null

  return (
    // A click on the card body selects the Space so the discovery map centres on its
    // pin (FR-1.1); links keep their own behaviour and open the profile page. This is a
    // pointer shortcut, not the only way in: keyboard users reach a Space on the map
    // from its pin (Leaflet pins take focus, and Enter opens the popup, which pans the
    // map to show it) and open it with the name or View Space link (D-031), so the card
    // itself needs no key handler.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <article
      data-testid={`space-card-${space.id}`}
      data-space-id={space.id}
      aria-label={`${space.name}, ${space.address}`}
      onMouseEnter={() => {
        setLocalHovered(true)
        onHover?.(space.id)
      }}
      onMouseLeave={() => {
        setLocalHovered(false)
        setPhotoIndex(0)
        onHover?.(null)
      }}
      onClick={(event) => {
        if (onSelect && isCardBodyClick(event.target)) onSelect(space.id)
      }}
      className={cn(
        onSelect && 'cursor-pointer',
        'group relative rounded-3xl border border-border/80 bg-card p-4 text-card-foreground shadow-card transition-all duration-200 outline-none',
        'focus-within:border-primary focus-within:ring-2 focus-within:ring-primary hover:-translate-y-1 hover:border-primary/35 hover:shadow-card-hover',
        isActive && 'border-primary shadow-card-hover ring-2 ring-primary',
        isHovered && !isActive && 'border-primary/45',
        className,
      )}
    >
      <div className="relative flex flex-col gap-3.5">
        {/* Top Luminous Media Frame or Soft Tinted Verified Bar */}
        {activePhotoUrl ? (
          <div className="relative aspect-[16/9] rounded-2xl bg-surface-subtle">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
            >
              <Image
                key={activePhotoUrl}
                src={activePhotoUrl}
                alt=""
                fill
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover transition-all duration-500 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-forest-deep/45 via-forest-deep/15 to-transparent" />
              {photos.length > 1 && (
                <div className="absolute inset-x-0 bottom-2.5 flex items-center justify-center gap-1.5">
                  {photos.map((url, idx) => (
                    <span
                      key={url}
                      className={cn(
                        'h-1.5 rounded-full transition-all duration-300',
                        idx === effectivePhotoIndex
                          ? 'w-4 bg-white shadow-xs'
                          : 'w-1.5 bg-white/60',
                      )}
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="relative flex flex-wrap items-start justify-between gap-2 p-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/92 px-3 py-1 text-xs font-semibold text-foreground shadow-xs backdrop-blur-md">
                <ShieldCheck
                  className="size-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>Verified Space</span>
              </span>
              <PriceTierBadge tier={space.price_tier} showSymbol className="shadow-xs" />
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface-subtle/90 px-3.5 py-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              <ShieldCheck
                className="size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>Verified Space</span>
            </span>
            <PriceTierBadge tier={space.price_tier} showSymbol />
          </div>
        )}

        {/* Middle Space Identity Block */}
        <div className="space-y-2.5 px-0.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="min-w-0 font-heading text-xl leading-snug font-bold tracking-[-0.02em] break-words text-foreground transition-colors group-hover:text-primary sm:text-2xl">
              <Link
                href={`/spaces/${space.id}`}
                onFocus={() => onHover?.(space.id)}
                onBlur={() => onHover?.(null)}
                onClick={() => onSelect?.(space.id)}
                className="decoration-primary/40 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                {space.name}
                <ViewSpaceTitlePendingIndicator />
              </Link>
            </h2>

            <ReviewRating
              average={space.avg_overall}
              count={space.review_count}
              data-testid={`space-rating-${space.id}`}
              className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-xs text-foreground"
            />
          </div>

          {/* Address and Distance (wraps cleanly at 200% zoom, #372) */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <div className="flex min-w-0 items-start gap-1.5">
              <MapPin
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span className="min-w-0 break-words">{space.address}</span>
            </div>
            {space.distance_km !== null && (
              <span
                data-testid={`distance-${space.id}`}
                className="inline-flex items-center font-semibold text-primary"
              >
                {space.distance_km} km away
              </span>
            )}
          </div>

          {/* Description Snippet: shortened by characters, never line-clamped (#372) */}
          {snippet && (
            <p className="text-sm leading-relaxed break-words text-foreground/85">
              {snippet}
            </p>
          )}

          {/* Curated Amenity Tags (FR-1.3, D-006) */}
          {space.curated_tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5" aria-label="Amenities">
              {space.curated_tags.map((tag) => (
                <span
                  key={tag.id}
                  className="inline-flex items-center rounded-full border border-primary/20 bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground"
                >
                  {tag.label}
                </span>
              ))}
            </div>
          )}

          {/* Custom Display Tags — distinct quiet neutral style (FR-1.3, D-006) */}
          {space.custom_tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5" aria-label="Host tags">
              {space.custom_tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center rounded-full border border-dashed border-border bg-surface-subtle px-2.5 py-0.5 text-xs text-muted-foreground"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Clean Daylight Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-3.5">
          <div className="min-w-0 space-y-0.5">
            <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Operating hours
            </span>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-medium text-foreground">
              <span className="flex items-center gap-1.5">
                <Clock className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span>{hoursLabel}</span>
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-sans text-[11px] font-semibold',
                  openNow
                    ? 'border-primary/20 bg-accent text-accent-foreground'
                    : 'border-border bg-surface-subtle text-muted-foreground',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-1.5 shrink-0 rounded-full',
                    openNow ? 'bg-primary' : 'bg-muted-foreground',
                  )}
                />
                <span>{openNow ? 'Open now' : 'Closed'}</span>
              </span>
            </div>
          </div>

          <Link
            href={`/spaces/${space.id}`}
            onFocus={() => onHover?.(space.id)}
            onBlur={() => onHover?.(null)}
            onClick={() => onSelect?.(space.id)}
            className="inline-flex min-h-12 min-w-12 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-forest-mid px-5 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 outline-none hover:from-primary-hover hover:to-forest-deep hover:shadow-card focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.98]"
          >
            <ViewSpaceLinkContent />
          </Link>
        </div>
      </div>
    </article>
  )
}
