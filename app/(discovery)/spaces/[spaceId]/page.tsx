import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { cache, type CSSProperties } from 'react'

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
import { getZoneRowCount } from '@/lib/seat-map/grid'
import { holdRefusalMessage, parseHoldRefusalReason } from '@/lib/payments/refusals'
import type { SeatMapUnit, SeatState } from '@/lib/seat-map/grid'
import { computeSpaceAvailability } from '@/lib/space/availability'
import { computeOperatingStatus } from '@/lib/space/format'
import { createClient } from '@/lib/supabase/server'
import { reviewListSchema } from '@/lib/validation/review'
import { spaceIdSchema } from '@/lib/validation/space'
import { AvailabilitySummary } from './_components/availability-summary'
import { SeatMapRefresh } from './_components/seat-map-refresh'
import { SpacePhotoGallery, type SpacePhoto } from './_components/space-photo-gallery'
import { SpaceProfileHeader } from './_components/space-profile-header'
import { SpaceReviews } from './_components/space-reviews'
import { SpaceTags, type CuratedTagData } from './_components/space-tags'
import { SpaceSeatMapView } from './_components/space-seat-map-view'
import { KitReady } from '../../_components/kit-ready'

import './space-profile.css'

// Discovery search lives at /spaces (STORY-08 design §1, step S1), so the back
// link and the closed and no-units notices return there.
const DISCOVERY_HREF = '/spaces'

// Canonical curated amenity category order matching the Host tagging form (STORY-08 design §3).
const CATEGORY_ORDER: Record<string, number> = {
  wifi: 0,
  power: 1,
  noise: 2,
  ac: 3,
}

/**
 * The Space, or null when the id is malformed, the Space is missing, or it isn't
 * Verified. D-055: only Verified Spaces are public, so a Hidden Space reads as
 * missing, even to its owning Host or an Administrator (RLS lets them read it).
 *
 * generateMetadata and the page both need it; React's cache() makes it one query
 * per request (Next's "Memoizing data requests").
 */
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

// The seat map's state words (space-seat-map-view.tsx), for the Hold again notice.
// That file is a Client Component, so its constant can't be imported into this one.
const SEAT_STATE_LABELS: Record<SeatState, string> = {
  available: 'Available',
  pending_payment: 'Pending Payment',
  reserved: 'Reserved',
  occupied: 'Occupied',
}

/**
 * Why a unit from the reservation history can't be held right now (STORY-16 design §3
 * Screen 3, D-077), or null when there is nothing to say: the unit is Available (the hold
 * panel opens as usual), no unit was named, or the Space is closed (its closed alert
 * says so instead, so only one closed alert appears).
 */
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
  if (!space) return { title: 'Space Not Found' }
  return {
    title: `${space.name}: study and co-working seats in ${space.address}`,
    description: `Pick an open unit on ${space.name}’s seat map and hold it before you travel.`,
  }
}

/**
 * Public Space Profile Server Component (STORY-11 design §0, §1, §3 Screen 1, FR-1.3, D-055, TSK-11.6).
 *
 * Enforces verified check (D-055): returns 404 notFound() for missing spaces,
 * invalid UUIDs, or hidden (pending/rejected) spaces, leaking no information
 * even to their owning Host or Administrators.
 *
 * Renders header with open/closed status badge, photo gallery, curated and custom tag
 * presentation (D-006), availability overview, seat map grid / list view with unit selection,
 * and closed / no-available-unit notices.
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

  // When auth.getUser() ran above, reuse the resolved user across viewer/review helpers
  // so we never make 3 duplicate auth round-trips, and skip user-only queries for
  // signed-out visitors. (When `authResult` is null in isolated mocks, fall through to
  // the helpers' default calls.)
  const hasResolvedAuth = authResult !== null
  const authUser = authResult?.data.user ?? null
  if (hasResolvedAuth && !authUser) {
    redirect(`/login?returnUrl=${encodeURIComponent(`/spaces/${space.id}`)}`)
  }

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
    // STORY-09's hold panel (design §3): what a hold costs here, and who is looking.
    getHoldTerms(supabase, space.id),
    hasResolvedAuth ? getHoldViewer(supabase, authUser) : getHoldViewer(supabase),
    // STORY-13's community reviews (design §1 & §3, TSK-13.4).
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
  // holdUnit's refusal, from `?refused=` (design §3): one message, above the seat map.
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

  // STORY-16's Hold again (design §3 Screen 3, D-077): the history links here with
  // `from=history`, and the profile says why the unit can't be held using today's state.
  // It never holds anything by itself (D-001). A closed Space keeps its one closed alert,
  // with a line added below, so it gets no second notice.
  const fromHistory = resolvedSearchParams.from === 'history'
  const holdAgainNotice = fromHistory
    ? holdAgainNoticeMessage({
        isOpen: operatingStatus.isOpen,
        unitRemoved: resolvedSearchParams.unit_removed === '1',
        unitParam,
        selectedUnit,
      })
    : null

  const hasTags = curatedTags.length > 0 || customTags.length > 0
  // One screen holds about five grid rows beside the ticket; a bigger map gets two (layout-v4 §2).
  const mapRows = zones.reduce((sum, zone) => sum + getZoneRowCount(zone.units) + 1, 0)
  const seatScreens = mapRows <= 6 ? 1 : 2
  // With nothing to read yet, the reviews block joins the photos section instead of an empty screen.
  const reviewsEmpty =
    reviewSummary !== null &&
    reviewsPage !== null &&
    myReviews !== null &&
    reviewSummary.reviewCount === 0 &&
    reviewsPage.reviews.length === 0 &&
    myReviews.length === 0 &&
    reviewableVisit === null
  const reviews = (
    <SpaceReviews
      spaceId={space.id}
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
      compact={reviewsEmpty}
    />
  )

  return (
    <main id="top" className="sp-page" data-kit-wait="">
      <SpaceProfileHeader
        space={space}
        operatingStatus={operatingStatus}
        holdFeeAmount={holdTerms?.feeAmount ?? null}
        paymentWindowMinutes={holdTerms?.paymentWindowMinutes ?? null}
        photos={photos}
        availability={{
          availableUnits: availability.availableUnits,
          totalUnits: availability.totalUnits,
        }}
      />

      {/* The seat map is the profile's working surface (TSK-11.5, STORY-09 hold, D-051). */}
      <section
        className="section ground-surface sp-seats"
        id="seats"
        style={
          {
            '--h': seatScreens,
            '--hm': seatScreens + 1,
            '--sp-ht': seatScreens + 1,
          } as CSSProperties
        }
        aria-labelledby="seat-selection-heading"
      >
        <div className="wrap">
          <div className="section-head sp-seats__head">
            <div>
              <h2 id="seat-selection-heading">
                Pick a unit on the seat map.{' '}
                <span className="muted">
                  {availability.totalUnits > 0
                    ? `${availability.availableUnits} of ${availability.totalUnits} units are Available now.`
                    : 'The Host hasn’t placed any units yet.'}
                </span>
              </h2>
            </div>
          </div>

          <AvailabilitySummary summary={availability} />

          {!operatingStatus.isOpen && (
            <div data-testid="seeker-space-closed" className="sp-note" role="status">
              <p>
                <b>This Space is closed now.</b> You can review seats and amenities;
                reservations open during operating hours.
              </p>
              {fromHistory && (
                <p data-testid="hold-again-closed">
                  You can&apos;t hold that unit while the Space is closed.
                </p>
              )}
              {availability.availableUnits > 0 && (
                <Link href={DISCOVERY_HREF} className="link sp-inline-link">
                  Explore other spaces
                </Link>
              )}
            </div>
          )}

          {refusalMessage && (
            <p role="alert" data-testid="hold-refusal" className="sp-note sp-note--error">
              {refusalMessage}
            </p>
          )}

          {holdAgainNotice && (
            <p role="status" data-testid="hold-again-notice" className="sp-note">
              {holdAgainNotice}
            </p>
          )}

          <SpaceSeatMapView
            zones={zones}
            isOpen={operatingStatus.isOpen}
            initialView={initialView}
            initialSelectedUnitId={unitParam}
            holdPanelConfig={holdPanelConfig}
            refreshControl={<SeatMapRefresh />}
          />
        </div>
      </section>

      {/* Photos and checked amenities (TSK-11.4, TSK-11.6, D-006), on the inverse ground. */}
      <section
        className="section ground-inverse sp-inside"
        id="inside"
        style={{ '--h': 1, '--hm': 2, '--sp-ht': 2 } as CSSProperties}
        aria-labelledby="space-photos-heading"
        data-moment="iris-opens"
      >
        <div className="wrap">
          <div className="section-head">
            <h2 id="space-photos-heading">
              Inside {space.name}.{' '}
              <span className="muted">
                {hasTags
                  ? 'Amenities an Administrator checked.'
                  : 'Photos from the Host.'}
              </span>
            </h2>
          </div>
          <div className="sp-inside__grid grid">
            {(hasTags || reviewsEmpty) && (
              <div className="span-4 sp-inside__side">
                {hasTags && (
                  <SpaceTags curatedTags={curatedTags} customTags={customTags} />
                )}
                {reviewsEmpty && reviews}
              </div>
            )}
            <SpacePhotoGallery
              spaceName={space.name}
              photos={photos}
              className={hasTags || reviewsEmpty ? 'span-7 start-6' : 'span-12'}
            />
          </div>
        </div>
      </section>

      {/* Community reviews and ratings (STORY-13, TSK-13.4, TSK-13.5, FR-4.1, FR-4.2) */}
      {!reviewsEmpty && reviews}
      <KitReady />
    </main>
  )
}
