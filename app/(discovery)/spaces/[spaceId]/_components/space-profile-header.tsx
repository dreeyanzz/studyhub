import Image from 'next/image'

import { formatPeso } from '@/lib/reservations/format'
import { formatOpeningHours, type SpaceOperatingStatus } from '@/lib/space/format'
import type { PriceTier } from '@/lib/validation/search'

import type { SpacePhoto } from './space-photo-gallery'

const PRICE_TIER_LABELS: Record<PriceTier, string> = {
  free: 'Free',
  budget: 'Budget',
  standard: 'Standard',
  premium: 'Premium',
}

/** A collage piece is at most two-thirds of the collage, cropped to its frame (~430px square beside the words). */
const COLLAGE_SIZES = '(max-width: 1023px) 70vw, 640px'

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
  operatingStatus: SpaceOperatingStatus
  /** Reservation hold fee in centavos (D-049), shown up front before a unit is picked. */
  holdFeeAmount?: number | null
  /** Minutes the Seeker has to pay once a hold starts (D-049). */
  paymentWindowMinutes?: number | null
  /** The Space's photos, oldest first; the first is the cover (STORY-11 design §3). */
  photos?: SpacePhoto[]
  availability?: {
    availableUnits: number
    totalUnits: number
  }
}

/**
 * The Space profile's first screen (STORY-11 design §3 Screen 1, FR-1.3, D-027, D-048), on the
 * taste-skill triptych hero (STORY-17): the Space's name, address and hours on the left, a collage
 * of its own photographs in the middle (none when the Host has uploaded none), and the one main
 * action on the right line. The reservation fee sits in the words, before any unit is picked (D-049).
 */
export function SpaceProfileHeader({
  space,
  operatingStatus,
  holdFeeAmount = null,
  paymentWindowMinutes = null,
  photos = [],
  availability,
}: SpaceProfileHeaderProps) {
  const hoursText = formatOpeningHours(space.opens_at, space.closes_at)
  const cover = photos[0]
  const second = photos[1]
  const third = photos[2]
  const hasUnits = (availability?.totalUnits ?? 0) > 0
  const lead =
    space.description?.trim() || `Study and co-working seats at ${space.address}.`

  const openCard = hasUnits ? (
    <div
      className="ly-piece sp-pc sp-pc--count"
      style={{ left: '4%', top: '6%', width: '40%' }}
    >
      <span className="sp-pc__label">Open now</span>
      <strong className="sp-pc__figure">
        {availability!.availableUnits}
        <small> of {availability!.totalUnits} units</small>
      </strong>
      <span className="sp-pc__meter" aria-hidden="true">
        <i
          style={{
            width: `${Math.round((availability!.availableUnits / availability!.totalUnits) * 100)}%`,
          }}
        />
      </span>
    </div>
  ) : null

  return (
    <section
      className="hero hero--triptych sp-hero"
      data-enter
      aria-labelledby="hero-h"
      data-testid="space-profile-header"
    >
      <div className="wrap">
        <div className="hero-text hero__grid grid">
          <div className={cover ? 'span-3 sp-hero__text' : 'span-6 sp-hero__text'}>
            <p
              className="hero-notice sp-status"
              data-open={operatingStatus.isOpen ? 'true' : 'false'}
            >
              <span aria-hidden="true" className="sp-status__dot" />
              {operatingStatus.displayText}
            </p>
            <h1 id="hero-h">Study seats at {space.name}</h1>
            <p className="hero__lead">{lead}</p>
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
                  <span className="muted"> · {paymentWindowMinutes} minutes to pay</span>
                ) : null}
              </p>
            ) : null}
          </div>

          {cover ? (
            <div
              className="ly-collage span-6 sp-hero__collage start-4"
              role="img"
              aria-label={`Photographs of ${space.name}`}
            >
              <div className="ly-collage__set is-on">
                <div
                  className="ly-piece"
                  style={{ left: '28%', top: '4%', width: '68%', height: '60%' }}
                >
                  <Image
                    src={cover.url}
                    alt=""
                    width={1200}
                    height={900}
                    sizes={COLLAGE_SIZES}
                    preload
                  />
                </div>
                {openCard}
              </div>
              <div className="ly-collage__set" aria-hidden="true">
                <div
                  className="ly-piece"
                  style={{ left: '4%', top: '4%', width: '62%', height: '56%' }}
                >
                  <Image
                    src={(second ?? cover).url}
                    alt=""
                    width={1200}
                    height={900}
                    sizes={COLLAGE_SIZES}
                  />
                </div>
                <div
                  className="ly-piece"
                  style={{ left: '52%', top: '36%', width: '44%', height: '60%' }}
                >
                  <Image
                    src={(third ?? cover).url}
                    alt=""
                    width={1200}
                    height={900}
                    sizes={COLLAGE_SIZES}
                  />
                </div>
              </div>
            </div>
          ) : null}

          <div className="span-3 hero__cta start-10">
            <a className="btn btn--primary" href="#seats">
              Hold a seat
              <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                <path className="m-arrow__stem" d="M1 6h8" />
                <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
