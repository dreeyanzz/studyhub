'use client'

import Image from 'next/image'
import { MapPin } from 'lucide-react'
import Link from 'next/link'
import { ReviewRating } from '@/components/review/review-rating'
import { SpaceFallbackArt } from '@/components/space/space-fallback-art'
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
import { cn } from '@/lib/utils'

interface SpaceCardProps {
  space: VerifiedSpaceSearchResult
  isActive?: boolean
  isHovered?: boolean
  activeTagIds?: string[]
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

function format12Hour(timeStr: string): string {
  const [rawH, rawM] = timeStr.slice(0, 5).split(':')
  const hour = Number(rawH)
  const minute = Number(rawM)
  if (Number.isNaN(hour) || Number.isNaN(minute)) {
    return timeStr.slice(0, 5)
  }
  const period = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  return minute === 0
    ? `${hour12} ${period}`
    : `${hour12}:${String(minute).padStart(2, '0')} ${period}`
}

function formatHours(opensAt: string, closesAt: string): string {
  if (isSpaceOpen24h(opensAt, closesAt)) {
    return '24h'
  }
  return `${format12Hour(opensAt)}–${format12Hour(closesAt)}`
}

/**
 * SpaceCard displays a streamlined study Space card in the discovery split layout
 * (STORY-08, FR-1.1, D-003, D-051, STORY-17).
 */
export function SpaceCard({
  space,
  isActive = false,
  isHovered = false,
  activeTagIds,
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
    }
  }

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

  const visibleTags = (() => {
    if (!space.curated_tags || space.curated_tags.length === 0) return []
    const activeSet = new Set(activeTagIds ?? [])
    const matched = space.curated_tags.filter((t) => activeSet.has(t.id))
    const rest = space.curated_tags.filter((t) => !activeSet.has(t.id))
    return [...matched, ...rest].slice(0, 3)
  })()

  const hasCoordinates = space.latitude !== null && space.longitude !== null
  const canSelectOnMap = Boolean(onSelect && hasCoordinates)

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
        if (canSelectOnMap && onSelect && isCardBodyClick(event.target)) {
          onSelect(space.id)
        }
      }}
      className={cn('card wq-card', canSelectOnMap && 'wq-card--selectable', className)}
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
        // No photographs yet: the Space's own artwork, dealt from its id (STORY-17), the same one its
        // profile shows behind its first screen.
        <div className="wq-card__media wq-card__media--art">
          <SpaceFallbackArt
            space={space}
            tagIds={space.curated_tags.map((tag) => tag.id)}
          />
        </div>
      )}

      <div className="wq-card__body">
        <div className="wq-card__head">
          <h2 className="wq-card__title">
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
          </h2>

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

        <div className="wq-card__location">
          <span className="wq-card__address">
            <MapPin className="wq-card__pin-icon" aria-hidden="true" />
            <span>{space.address}</span>
          </span>
          {space.distance_km !== null && (
            <span data-testid={`distance-${space.id}`} className="wq-card__distance">
              {space.distance_km} km
            </span>
          )}
        </div>

        {visibleTags.length > 0 && (
          <div className="wq-card__tags" role="group" aria-label="Space amenities">
            {visibleTags.map((tag) => (
              <span
                key={tag.id}
                data-matched={activeTagIds?.includes(tag.id) ? 'true' : undefined}
                className="wq-spec-chip"
              >
                {tag.label}
              </span>
            ))}
          </div>
        )}

        <div className="wq-card__foot">
          <div className="wq-card__status-row">
            {hasUnitCounts && (
              <span className="wq-card__avail" data-tone={availabilityTone}>
                <span className="wq-card__avail-dot" aria-hidden="true" />
                {availableCount === 0 ? 'Full' : `${availableCount}/${totalCount} open`}
              </span>
            )}
            <span className="wq-card__open-state" data-open={openNow ? 'true' : 'false'}>
              {openNow ? `Open · ${hoursLabel}` : `Closed · ${hoursLabel}`}
            </span>
          </div>

          <div className="wq-card__actions">
            {onSelect && (
              <button
                type="button"
                disabled={!hasCoordinates}
                onClick={() => {
                  if (hasCoordinates) onSelect(space.id)
                }}
                aria-label={
                  hasCoordinates
                    ? `Show ${space.name} on map`
                    : `${space.name} has no map pin yet`
                }
                data-testid={`show-on-map-${space.id}`}
                className="wq-card__map-btn"
              >
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                <span>{hasCoordinates ? 'On map' : 'No map pin'}</span>
              </button>
            )}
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
      </div>
    </article>
  )
}
