import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache, type CSSProperties } from 'react'
import { AlertCircle, Clock, Info } from 'lucide-react'

import { AvailabilitySummary } from '@/app/(public)/spaces/[spaceId]/_components/availability-summary'
import { SeatMapRefresh } from '@/app/(public)/spaces/[spaceId]/_components/seat-map-refresh'
import {
  SpacePhotoGallery,
  type SpacePhoto,
} from '@/app/(public)/spaces/[spaceId]/_components/space-photo-gallery'
import { SpaceProfileHeader } from '@/app/(public)/spaces/[spaceId]/_components/space-profile-header'
import { SpaceReviews } from '@/app/(public)/spaces/[spaceId]/_components/space-reviews'
import { SpaceSeatMapView } from '@/app/(public)/spaces/[spaceId]/_components/space-seat-map-view'
import { type CuratedTagData } from '@/app/(public)/spaces/[spaceId]/_components/space-tags'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { getHoldTerms, getHoldViewer } from '@/lib/data/reservations'
import {
  getMyReviewableVisit,
  getMyReviews,
  getMyShortName,
  getReviewSummaries,
  getSpaceReviews,
  type SpaceReviewSummary,
} from '@/lib/data/reviews'
import { getSeatMap } from '@/lib/data/seat-map'
import { holdRefusalMessage, parseHoldRefusalReason } from '@/lib/payments/refusals'
import { formatPeso } from '@/lib/reservations/format'
import type { SeatMapUnit, SeatState } from '@/lib/seat-map/grid'
import { computeSpaceAvailability } from '@/lib/space/availability'
import { computeOperatingStatus } from '@/lib/space/format'
import { createClient } from '@/lib/supabase/server'
import { reviewListSchema } from '@/lib/validation/review'
import { spaceIdSchema, type PriceTier } from '@/lib/validation/space'

const DISCOVERY_HREF = '/spaces'

const CATEGORY_ORDER: Record<string, number> = {
  wifi: 0,
  power: 1,
  noise: 2,
  ac: 3,
}

const getVerifiedSpace = cache(async (rawSpaceId: string) => {
  const parsedId = spaceIdSchema.safeParse(rawSpaceId)
  if (!parsedId.success) {
    return null
  }

  const supabase = await createClient()
  const { data: space } = await supabase
    .from('spaces')
    .select('id, name, description, address, opens_at, closes_at, price_tier, status')
    .eq('id', parsedId.data)
    .maybeSingle()

  return space?.status === 'verified' ? space : null
})

const SEAT_STATE_LABELS: Record<SeatState, string> = {
  available: 'Available',
  pending_payment: 'Pending Payment',
  reserved: 'Reserved',
  occupied: 'Occupied',
}

function holdAgainNoticeMessage({
  isOpen,
  unitRemoved,
  unitParam,
  selectedUnit,
}: {
  isOpen: boolean
  unitRemoved: boolean
  unitParam: string | undefined
  selectedUnit: SeatMapUnit | undefined
}): string | null {
  if (!isOpen) {
    return null
  }
  if (unitRemoved || (unitParam !== undefined && !selectedUnit)) {
    return 'The unit you held before was removed. Pick another Available unit below.'
  }
  if (selectedUnit && selectedUnit.seatState !== 'available') {
    const stateLabel = SEAT_STATE_LABELS[selectedUnit.seatState] ?? selectedUnit.seatState
    return `${selectedUnit.label} is taken right now (${stateLabel}). Pick another Available unit below.`
  }
  return null
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ spaceId: string }>
}): Promise<Metadata> {
  const { spaceId } = await params
  const space = await getVerifiedSpace(spaceId)
  const title = space ? `${space.name} — Worq` : 'Space Not Found'
  const description = space
    ? `Inspect Host-updated seats, amenities, and verified reviews at ${space.name} (${space.address}), then hold an exact unit on Worq.`
    : 'Study and co-working Space profile on Worq.'

  return {
    title: { absolute: title },
    description,
    openGraph: {
      type: 'website',
      title,
      description,
      images: [
        {
          url: '/images/public-landing/share.jpg',
          width: 1440,
          height: 900,
          alt: space ? `${space.name} on Worq` : 'Worq Space profile',
        },
      ],
    },
    twitter: { card: 'summary_large_image' },
    other: {
      'page-type': 'software',
      'site-kind': 'software',
      'theme-color': '#f8f9f3',
    },
  }
}

/**
 * Public Space Profile Server Component (STORY-11 + STORY-09 + STORY-13 + STORY-17).
 *
 * Renders publicly for all visitors so Seekers can inspect photos, verified amenities,
 * Host-updated seat maps, and reviews before signing in; seat holding is gated in
 * HoldUnitPanel to signed-in Seekers.
 */
export default async function SpaceProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ spaceId: string }>
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { spaceId } = await params
  const resolvedSearchParams = searchParams ? await searchParams : {}
  const viewParam =
    typeof resolvedSearchParams.view === 'string' ? resolvedSearchParams.view : undefined
  const unitParam =
    typeof resolvedSearchParams.unit === 'string' ? resolvedSearchParams.unit : undefined
  const initialView = viewParam === 'list' ? 'list' : 'grid'
  const { sort: reviewSort, reviews: reviewShown } =
    reviewListSchema.parse(resolvedSearchParams)

  const supabase = await createClient()
  const [space, authResult] = await Promise.all([
    getVerifiedSpace(spaceId),
    supabase.auth ? supabase.auth.getUser() : Promise.resolve(null),
  ])
  if (!space) {
    notFound()
  }

  const hasResolvedAuth = authResult !== null
  const authUser = authResult?.data.user ?? null

  const [
    zones,
    { data: storageFiles },
    { data: curatedTagRows },
    { data: customTagRows },
    holdTerms,
    viewer,
    reviewSummaries,
    reviewsPage,
    myReviews,
    reviewableVisit,
    viewerShortName,
  ] = await Promise.all([
    getSeatMap(supabase, space.id),
    supabase.storage.from('space-photos').list(space.id, {
      sortBy: { column: 'created_at', order: 'asc' },
    }),
    supabase
      .from('space_curated_tags')
      .select('tag_id, curated_tags(id, category, label, display_order)')
      .eq('space_id', space.id),
    supabase
      .from('space_custom_tags')
      .select('name')
      .eq('space_id', space.id)
      .order('created_at'),
    getHoldTerms(supabase, space.id),
    hasResolvedAuth ? getHoldViewer(supabase, authUser) : getHoldViewer(supabase),
    getReviewSummaries(supabase, [space.id]),
    getSpaceReviews(supabase, space.id, { sort: reviewSort, shown: reviewShown }),
    hasResolvedAuth
      ? authUser
        ? getMyReviews(supabase, space.id, authUser.id)
        : Promise.resolve([])
      : getMyReviews(supabase, space.id),
    hasResolvedAuth
      ? authUser
        ? getMyReviewableVisit(supabase, space.id)
        : Promise.resolve(null)
      : getMyReviewableVisit(supabase, space.id),
    hasResolvedAuth
      ? authUser
        ? getMyShortName(supabase, authUser)
        : Promise.resolve('Worq Seeker')
      : getMyShortName(supabase),
  ])

  const reviewSummary: SpaceReviewSummary | null =
    reviewSummaries === null
      ? null
      : (reviewSummaries.get(space.id) ?? {
          spaceId: space.id,
          reviewCount: 0,
          avgQuietness: null,
          avgWifiReliability: null,
          avgCleanliness: null,
          avgComfort: null,
          avgOverall: null,
        })
  const availability = computeSpaceAvailability(zones)
  const operatingStatus = computeOperatingStatus(space.opens_at, space.closes_at)

  const photos: SpacePhoto[] = (storageFiles ?? [])
    .filter((f) => f.name && !f.name.startsWith('.'))
    .map((f) => ({
      name: f.name,
      url: supabase.storage.from('space-photos').getPublicUrl(`${space.id}/${f.name}`)
        .data.publicUrl,
    }))

  const curatedTags: CuratedTagData[] = (curatedTagRows ?? [])
    .map((row) => row.curated_tags)
    .filter((tag): tag is NonNullable<typeof tag> => Boolean(tag?.id && tag?.label))
    .sort((a, b) => {
      const catDiff =
        (CATEGORY_ORDER[a.category] ?? 99) - (CATEGORY_ORDER[b.category] ?? 99)
      if (catDiff !== 0) return catDiff
      const orderDiff = (a.display_order ?? 0) - (b.display_order ?? 0)
      if (orderDiff !== 0) return orderDiff
      return a.label.localeCompare(b.label)
    })
    .map(({ id, category, label }) => ({ id, category, label }))

  const customTags: string[] = (customTagRows ?? [])
    .map((row) => row.name)
    .filter(Boolean)

  const selectedUnit = zones.flatMap((zone) => zone.units).find((u) => u.id === unitParam)
  const refusal = parseHoldRefusalReason(resolvedSearchParams.refused)
  const refusalMessage = refusal
    ? holdRefusalMessage(refusal, {
        unitLabel: selectedUnit?.label ?? 'This unit',
        currentHold: viewer.currentHold,
      })
    : null
  const holdPanelConfig = {
    spaceId: space.id,
    terms: holdTerms,
    viewerRole: viewer.role,
    currentHold: viewer.currentHold
      ? {
          id: viewer.currentHold.id,
          unitLabel: viewer.currentHold.unitLabel,
          spaceName: viewer.currentHold.spaceName,
        }
      : null,
  }

  const fromHistory = resolvedSearchParams.from === 'history'
  const holdAgainNotice = fromHistory
    ? holdAgainNoticeMessage({
        isOpen: operatingStatus.isOpen,
        unitRemoved: resolvedSearchParams.unit_removed === '1',
        unitParam,
        selectedUnit,
      })
    : null

  return (
    <main id="top">
      {/* Section 1: Split Editorial Space Header + Multi-Photo Gallery */}
      <section
        className="hero hero--split section wq-sp-overview"
        id="space-overview"
        data-enter=""
        style={{ '--h': 1, '--hm': 1 } as CSSProperties}
        aria-label={`${space.name} overview`}
      >
        <div className="wrap">
          <div className="hero-text hero__grid wq-sp-hero-grid">
            <SpaceProfileHeader
              name={space.name}
              address={space.address}
              opensAt={space.opens_at}
              closesAt={space.closes_at}
              priceTier={space.price_tier as PriceTier}
              description={space.description}
              operatingStatus={operatingStatus}
              averageRating={reviewSummary?.avgOverall ?? null}
              reviewCount={reviewSummary?.reviewCount ?? 0}
              curatedTags={curatedTags}
              customTags={customTags}
            />

            <div className="wq-sp-col-right">
              <SpacePhotoGallery spaceName={space.name} photos={photos} />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Interactive Snap-Grid Seat Map & Sticky Reserve-Now Panel */}
      <section
        className="section ground-surface wq-sp-workspace"
        id="seat-map"
        style={{ '--h': 1, '--hm': 2 } as CSSProperties}
        aria-labelledby="seat-map-h"
      >
        <div className="wrap">
          <div className="wq-sp-workspace__head">
            <div>
              <h2 id="seat-map-h" className="wq-sp-workspace__title">
                Seat map
              </h2>
              <AvailabilitySummary
                availableCount={availability.availableUnits}
                totalCount={availability.totalUnits}
                lastHostUpdatedAt={availability.oldestAvailableUpdatedAt}
              />
            </div>

            <div className="wq-sp-workspace__controls">
              <SeatMapRefresh />
            </div>
          </div>

          <div className="space-y-4">
            {!operatingStatus.isOpen && (
              <Alert
                data-testid="seeker-space-closed"
                variant="default"
                className="rounded-xl border border-[#173c2d]/18 bg-[#f8f9f3]"
              >
                <Clock className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                <AlertTitle>This Space is closed now</AlertTitle>
                <AlertDescription className="space-y-2">
                  <p>
                    You can review seats and amenities; reservations open during operating
                    hours.
                  </p>
                  {fromHistory && (
                    <p data-testid="hold-again-closed">
                      You can&apos;t hold that unit while the Space is closed.
                    </p>
                  )}
                  {availability.availableUnits > 0 && (
                    <div>
                      <Link
                        href={DISCOVERY_HREF}
                        className="inline-flex min-h-11 items-center font-medium text-[#215c3f] underline underline-offset-4 hover:text-[#173c2d]"
                      >
                        Explore other spaces
                      </Link>
                    </div>
                  )}
                </AlertDescription>
              </Alert>
            )}

            {refusalMessage && (
              <Alert
                variant="destructive"
                role="alert"
                data-testid="hold-refusal"
                className="rounded-xl border-destructive/30 bg-[#f8f9f3]"
              >
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                <AlertDescription>{refusalMessage}</AlertDescription>
              </Alert>
            )}

            {holdAgainNotice && (
              <Alert
                role="status"
                data-testid="hold-again-notice"
                className="rounded-xl border-[#215c3f]/30 bg-[#f8f9f3]"
              >
                <Info className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                <AlertDescription>{holdAgainNotice}</AlertDescription>
              </Alert>
            )}

            <SpaceSeatMapView
              zones={zones}
              isOpen={operatingStatus.isOpen}
              initialView={initialView}
              initialSelectedUnitId={unitParam}
              coverPhotoUrl={photos[0]?.url ?? null}
              spaceName={space.name}
              holdPanelConfig={holdPanelConfig}
            />
          </div>
        </div>
      </section>

      {/* Section 3: Host-Updated Availability Guarantee (dealt moment: liquid-type) */}
      <section
        className="section statement wq-fresh-section"
        id="host-updated"
        style={{ '--h': 1, '--hm': 1 } as CSSProperties}
        aria-labelledby="freshness-h"
      >
        <div className="wrap">
          <h2
            id="freshness-h"
            className="mo-lt__type"
            data-moment="liquid-type"
            data-moment-opts='{"strength": 0.9}'
          >
            Host-updated seat maps
          </h2>
          <div className="wq-fresh-grid grid">
            <p className="span-5 wq-fresh-lead">
              Every seat timestamp records when the Host last confirmed that unit. Holds,
              lapses, and check-ins lock units automatically without shifting the Host
              freshness clock.
            </p>
            <ul className="span-6 wq-fresh-rows start-7">
              <li>
                <b>Payment window</b>
                <span>
                  {holdTerms
                    ? `Complete the ${formatPeso(holdTerms.feeAmount)} fee within ${holdTerms.paymentWindowMinutes} minutes to lock your unit.`
                    : 'Complete the sandbox reservation fee within 10 minutes to lock your unit.'}
                </span>
              </li>
              <li>
                <b>Travel wait window</b>
                <span>
                  Pick how long the Host holds your seat after payment so you arrive
                  without rushing.
                </span>
              </li>
              <li>
                <b>QR check-in</b>
                <span>
                  Scan your booking QR at the desk when you arrive to mark the unit
                  occupied and leave a verified review.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Section 4: Community Reviews */}
      <section
        className="section ground-surface wq-sp-reviews"
        id="reviews"
        style={{ '--h': 1, '--hm': 1 } as CSSProperties}
        aria-labelledby="reviews-heading"
      >
        <div className="wrap">
          <SpaceReviews
            spaceId={space.id}
            spaceName={space.name}
            previewPhotoUrl={photos[1]?.url ?? photos[0]?.url ?? null}
            summary={reviewSummary}
            reviewsPage={reviewsPage}
            myReviews={myReviews}
            reviewableVisit={reviewableVisit}
            viewerShortName={viewerShortName}
            canReport={viewer.role !== null}
            sort={reviewSort}
            shown={reviewShown}
            view={viewParam === 'list' ? 'list' : undefined}
            unit={unitParam}
          />
        </div>
      </section>
    </main>
  )
}
