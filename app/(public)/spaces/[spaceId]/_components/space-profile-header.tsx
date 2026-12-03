import Link from 'next/link'

import { formatOpeningHours, type SpaceOperatingStatus } from '@/lib/space/format'
import type { PriceTier } from '@/lib/validation/space'
import { SpaceTags, type CuratedTagData } from './space-tags'

const PRICE_TIER_LABELS: Record<PriceTier, string> = {
  free: 'Free',
  budget: 'Budget',
  standard: 'Standard',
  premium: 'Premium',
}

export interface SpaceProfileHeaderProps {
  name: string
  address: string
  opensAt: string
  closesAt: string
  priceTier: PriceTier
  description: string | null
  operatingStatus: SpaceOperatingStatus
  averageRating?: number | null
  reviewCount?: number
  curatedTags?: CuratedTagData[]
  customTags?: string[]
}

/**
 * Editorial hero header for the public Space profile (STORY-11 + STORY-17).
 * Uses .hero-text flush on the Worq .wrap grid with category-clear H1,
 * scannable operating specs, primary Hold CTA, and amenity tags.
 */
export function SpaceProfileHeader({
  name,
  address,
  opensAt,
  closesAt,
  priceTier,
  description,
  operatingStatus,
  averageRating,
  reviewCount = 0,
  curatedTags = [],
  customTags = [],
}: SpaceProfileHeaderProps) {
  const hours = formatOpeningHours(opensAt, closesAt)
  const tierLabel = PRICE_TIER_LABELS[priceTier] ?? priceTier

  return (
    <div className="wq-sp-head wq-sp-col-left">
      <h1 className="wq-sp-head__title" data-enter="">
        {name}: study &amp; co-working seats
      </h1>

      <p className="wq-sp-meta">
        <span
          className={`wq-sp-status ${
            operatingStatus.isOpen ? 'wq-sp-status--open' : 'wq-sp-status--closed'
          }`}
        >
          {operatingStatus.displayText}
        </span>
        <span>{address}</span>
        {!operatingStatus.is24Hours ? (
          <span className="wq-sp-meta__mono">{hours}</span>
        ) : null}
        <span className="wq-sp-meta__mono">{tierLabel}</span>
        {reviewCount > 0 && averageRating != null ? (
          <a href="#reviews" className="wq-sp-meta__mono underline underline-offset-4">
            {averageRating.toFixed(1)} ({reviewCount}{' '}
            {reviewCount === 1 ? 'review' : 'reviews'})
          </a>
        ) : null}
      </p>

      {description ? <p className="wq-sp-desc">{description}</p> : null}

      <div className="wq-sp-hero-actions">
        <a className="btn btn--primary" href="#seat-map">
          Hold a seat
        </a>
        <Link href="/spaces" className="btn btn--ghost">
          All Spaces
        </Link>
      </div>

      <SpaceTags curatedTags={curatedTags} customTags={customTags} />
    </div>
  )
}
