import Link from 'next/link'
import type { ReactNode } from 'react'

import { ReviewRating } from '@/components/review/review-rating'
import { SpaceAvatar } from '@/components/space/space-avatar'
import { formatPeso } from '@/lib/reservations/format'
import { formatOpeningHours, type SpaceOperatingStatus } from '@/lib/space/format'
import type { PriceTier } from '@/lib/validation/search'

import {
  SpacePhotoBackdrop,
  SpacePhotoControls,
  SpacePhotosProvider,
  type SpacePhoto,
} from './space-photo-gallery'

const PRICE_TIER_LABELS: Record<PriceTier, string> = {
  free: 'Free',
  budget: 'Budget',
  standard: 'Standard',
  premium: 'Premium',
}

export interface SpaceProfileHeaderProps {
  space: {
    id: string
    name: string
    description: string | null
    address: string
    opens_at: string
    closes_at: string
    price_tier: PriceTier
  }
  /** Optional square Space profile picture/logo URL (space-avatars bucket). */
  avatarUrl?: string | null
  operatingStatus: SpaceOperatingStatus
  /** Live unit availability count surfaced directly in the hero. */
  availability?: { availableUnits: number; totalUnits: number } | null
  /** Community rating summary surfaced directly in the hero. */
  reviewSummary?: { avgOverall: number | null; reviewCount: number } | null
  /** Reservation hold fee in centavos (D-049), shown up front before a unit is picked. */
  holdFeeAmount?: number | null
  /** Minutes the Seeker has to pay once a hold starts (D-049). */
  paymentWindowMinutes?: number | null
  /** The Space's photos, oldest first; they crossfade behind the first screen (STORY-11 design §3). */
  photos?: SpacePhoto[]
  /** The panel on the right: the checked amenities and the Host's tags (D-006), and the reviews
   *  block while there are none to read. Nothing renders there when it is empty. */
  side?: ReactNode
  /** Curated tag ids; with no photographs they help pick the Space's artwork. */
  tagIds?: readonly string[]
}

/**
 * The Space profile's first screen (STORY-11 design §3 Screen 1, FR-1.3, D-027, D-048, STORY-17):
 * the Space's own photographs crossfade edge to edge behind it under a dark scrim. On the left the
 * Space's name, description, address, hours and price tier, the reservation fee before any unit is
 * picked (D-049), the one main action and the way into the photos; on the right the amenities panel.
 */
export function SpaceProfileHeader({
  space,
  avatarUrl = null,
  operatingStatus,
  availability = null,
  reviewSummary = null,
  holdFeeAmount = null,
  paymentWindowMinutes = null,
  photos = [],
  side,
  tagIds = [],
}: SpaceProfileHeaderProps) {
  const hoursText = formatOpeningHours(space.opens_at, space.closes_at)
  const lead =
    space.description?.trim() || `Study and co-working seats at ${space.address}.`
  const hasPhotos = photos.length > 0

  return (
    <section
      className="hero ground-inverse sp-hero"
      data-backdrop={hasPhotos ? 'photos' : 'ambient'}
      data-enter
      aria-labelledby="hero-h"
      data-testid="space-profile-header"
    >
      <SpacePhotosProvider
        spaceId={space.id}
        spaceName={space.name}
        tagIds={tagIds}
        photos={photos}
      >
        <SpacePhotoBackdrop />
        <div className="wrap">
          <div className="sp-hero__grid grid">
            <div className="span-6 sp-hero__text">
              <Link href="/spaces" className="sp-hero__back">
                <span aria-hidden="true">←</span> All spaces
              </Link>
              <div className="sp-hero__identity">
                <SpaceAvatar
                  spaceId={space.id}
                  spaceName={space.name}
                  avatarUrl={avatarUrl}
                  size="md"
                  tone="inverse"
                />
                <p
                  className="hero-notice sp-status"
                  data-open={operatingStatus.isOpen ? 'true' : 'false'}
                >
                  <span aria-hidden="true" className="sp-status__dot" />
                  {operatingStatus.displayText}
                </p>
              </div>
              <h1 id="hero-h" className="sp-hero__title">
                {/* The category stays in the heading (it says what the page offers); the Space's
                    own name is the line that stands out. */}
                <span className="sp-hero__kicker">Study seats at</span>{' '}
                <span className="sp-hero__name">{space.name}</span>
              </h1>
              <p className="hero__lead">{lead}</p>
              {(availability && availability.totalUnits > 0) ||
              (reviewSummary && reviewSummary.reviewCount > 0) ? (
                <div className="sp-hero__meta-pills">
                  {availability && availability.totalUnits > 0 ? (
                    <span className="sp-hero__avail-pill">
                      <span className="sp-status__dot" aria-hidden="true" />
                      {availability.availableUnits === 0
                        ? 'All seats taken right now'
                        : `${availability.availableUnits} of ${availability.totalUnits} seats free now`}
                    </span>
                  ) : null}
                  {reviewSummary && reviewSummary.reviewCount > 0 ? (
                    <ReviewRating
                      average={reviewSummary.avgOverall}
                      count={reviewSummary.reviewCount}
                      className="sp-hero__rating-pill"
                    />
                  ) : null}
                </div>
              ) : null}
              <p className="sp-hero__where">
                {space.address}
                <span className="muted">
                  {' · '}
                  {operatingStatus.is24Hours ? '' : `${hoursText} · `}
                  {PRICE_TIER_LABELS[space.price_tier] ?? space.price_tier} tier
                </span>
              </p>
              {typeof holdFeeAmount === 'number' ? (
                <p className="sp-hero__fee">
                  <b>{formatPeso(holdFeeAmount)}</b> reservation fee
                  {paymentWindowMinutes ? (
                    <span className="muted">
                      {' '}
                      · {paymentWindowMinutes} minutes to pay
                    </span>
                  ) : null}
                </p>
              ) : null}
              <div className="sp-hero__actions">
                <a className="btn btn--primary" href="#seats">
                  Hold a seat
                  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                    <path className="m-arrow__stem" d="M1 6h8" />
                    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
                  </svg>
                </a>
                <SpacePhotoControls />
              </div>
            </div>
            {side ? <div className="span-5 sp-hero__side start-8">{side}</div> : null}
          </div>
        </div>
      </SpacePhotosProvider>
    </section>
  )
}
