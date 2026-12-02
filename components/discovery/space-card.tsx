'use client'

import Image from 'next/image'
import { Clock, MapPin } from 'lucide-react'
import Link from 'next/link'
import { ReviewRating } from '@/components/review/review-rating'
import { FreshnessBadge } from '@/components/space/freshness-badge'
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
  /** When false, clicking the title or "Inspect seats" prompts the visitor to log in instead of opening the seat map. */
  canInspectSeats?: boolean
  onRequireAuth?: (space: Pick<VerifiedSpaceSearchResult, 'id' | 'name'>) => void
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

function formatHours(opensAt: string, closesAt: string): string {
  if (isSpaceOpen24h(opensAt, closesAt)) {
    return 'Open 24 Hours'
  }
  const open = opensAt.slice(0, 5)
  const close = closesAt.slice(0, 5)
  return `${open} – ${close}`
}

/**
 * SpaceCard displays a verified study Space in the discovery split layout
 * (STORY-08, FR-1.1, D-003, D-051, STORY-17).
 *
 * Uses the kit's `.card` class so the motion layer lifts the card 2px and zooms
 * its clean unobstructed photograph 1.03 on hover with zero overlays or captions.
 */
export function SpaceCard({
  space,
  isActive = false,
  isHovered = false,
  isOpen,
  canInspectSeats = true,
  onRequireAuth,
  onHover,
  onSelect,
  className,
}: SpaceCardProps) {
  const handleInspectClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!canInspectSeats && onRequireAuth) {
      event.preventDefault()
      onRequireAuth({ id: space.id, name: space.name })
      return
    }
    onSelect?.(space.id)
  }
  const snippet = space.description
    ? formatDescriptionSnippet(space.description, 108)
    : ''
  const hoursLabel = formatHours(space.opens_at, space.closes_at)
  const openNow =
    isOpen ??
    isSpaceOpenNow(space.opens_at, space.closes_at, getManilaMinutesFromDate(new Date()))

  const coverPhotoUrl =
    (space.photo_urls && space.photo_urls.length > 0 ? space.photo_urls[0] : null) ??
    space.cover_photo_url ??
    null

  const hasUnitCounts =
    typeof space.total_units === 'number' &&
    space.total_units > 0 &&
    typeof space.available_units === 'number'
  const availableCount = hasUnitCounts ? (space.available_units ?? 0) : null
  const totalCount = hasUnitCounts ? (space.total_units ?? 0) : null
  const availabilityTone =
    availableCount === null
      ? 'verified'
      : availableCount === 0
        ? 'full'
        : availableCount <= 2
          ? 'few'
          : 'open'

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <article
      data-testid={`space-card-${space.id}`}
      data-space-id={space.id}
      data-active={isActive ? 'true' : undefined}
      data-hovered={isHovered && !isActive ? 'true' : undefined}
      aria-label={`${space.name}, ${space.address}`}
      onMouseEnter={() => onHover?.(space.id)}
      onMouseLeave={() => onHover?.(null)}
      onClick={(event) => {
        if (onSelect && isCardBodyClick(event.target)) onSelect(space.id)
      }}
      className={cn('card wq-card', onSelect && 'wq-card--selectable', className)}
    >
      {coverPhotoUrl ? (
        <div className="wq-card__media">
          <Image
            src={coverPhotoUrl}
            alt={`${space.name} study room`}
            width={580}
            height={326}
            loading="lazy"
            sizes="(max-width: 639px) 342px, (max-width: 1023px) 720px, 580px"
            className="frame__img wq-card__img"
          />
        </div>
      ) : (
        <div
          className="wq-card__media wq-card__media--units"
          role="img"
          aria-label={`${space.name} unit availability overview: ${
            hasUnitCounts
              ? `${availableCount} of ${totalCount} units available`
              : 'Verified study Space'
          }`}
        >
          <div className="wq-unit-preview" aria-hidden="true">
            {Array.from({ length: Math.min(12, Math.max(6, totalCount ?? 8)) }).map(
              (_, idx) => {
                const isOpenUnit =
                  hasUnitCounts && availableCount !== null
                    ? idx <
                      Math.round(
                        (availableCount / (totalCount || 1)) *
                          Math.min(12, Math.max(6, totalCount ?? 8)),
                      )
                    : idx % 3 !== 0
                return (
                  <span
                    key={idx}
                    className="wq-unit-preview__cell"
                    data-st={isOpenUnit ? 'available' : 'occupied'}
                  />
                )
              },
            )}
          </div>
        </div>
      )}

      <div className="wq-card__body">
        <div className="wq-card__head">
          <h3 className="wq-card__title">
            <Link
              href={`/spaces/${space.id}`}
              prefetch={false}
              onFocus={() => onHover?.(space.id)}
              onBlur={() => onHover?.(null)}
              onClick={handleInspectClick}
              className="wq-card__title-link"
            >
              {space.name}
              <ViewSpaceTitlePendingIndicator />
            </Link>
          </h3>

          <div className="wq-card__head-meta">
            <PriceTierBadge tier={space.price_tier} showSymbol />
            <ReviewRating
              average={space.avg_overall}
              count={space.review_count}
              data-testid={`space-rating-${space.id}`}
              className="wq-card__rating"
            />
          </div>
        </div>

        <div className="wq-card__status-row">
          <span className="wq-card__avail" data-tone={availabilityTone}>
            <span className="wq-card__avail-dot" aria-hidden="true" />
            {hasUnitCounts
              ? availableCount === 0
                ? `Full · 0 of ${totalCount} units`
                : `${availableCount} of ${totalCount} units available`
              : 'Verified Space'}
          </span>

          {space.host_updated_at && (
            <FreshnessBadge date={space.host_updated_at} className="wq-card__freshness" />
          )}
        </div>

        <div className="wq-card__location">
          <span className="wq-card__address">
            <MapPin className="wq-card__pin-icon" aria-hidden="true" />
            <span>{space.address}</span>
          </span>
          {space.distance_km !== null && (
            <span data-testid={`distance-${space.id}`} className="wq-card__distance">
              {space.distance_km} km away
            </span>
          )}
        </div>

        {snippet && <p className="wq-card__snippet">{snippet}</p>}

        {space.curated_tags.length > 0 && (
          <div className="wq-card__tags" aria-label="Space amenities">
            {space.curated_tags.slice(0, 4).map((tag) => (
              <span key={tag.id} className="wq-spec-chip">
                {tag.label}
              </span>
            ))}
          </div>
        )}

        <div className="wq-card__foot">
          <div className="wq-card__hours">
            <Clock className="wq-card__clock-icon" aria-hidden="true" />
            <span className="wq-card__hours-text">{hoursLabel}</span>
            <span className="wq-card__open-state" data-open={openNow ? 'true' : 'false'}>
              {openNow ? 'Open now' : 'Closed'}
            </span>
          </div>

          <Link
            href={`/spaces/${space.id}`}
            prefetch={false}
            onFocus={() => onHover?.(space.id)}
            onBlur={() => onHover?.(null)}
            onClick={handleInspectClick}
            className="link wq-card__cta"
          >
            <ViewSpaceLinkContent />
          </Link>
        </div>
      </div>
    </article>
  )
}
