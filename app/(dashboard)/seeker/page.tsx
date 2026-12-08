import type { Metadata, Viewport } from 'next'
import { redirect } from 'next/navigation'

import { getReservationHistory } from '@/lib/data/history'
import { getMyReservation } from '@/lib/data/reservations'
import {
  attachDiscoverySpacePhotos,
  getManilaMinutesFromDate,
  isSpaceOpenNow,
  searchVerifiedSpaces,
} from '@/lib/data/spaces'
import { formatOpeningHours } from '@/lib/space/format'
import { createClient } from '@/lib/supabase/server'

import './seeker.css'

import { BentoColumn, BentoTile, SeekerBentoGrid } from './_components/bento-motion'
import { CurrentHoldCard } from './_components/current-hold-card'
import { buildRotationSpaces, computeStudyRhythm } from './_components/dashboard-helpers'
import { FeaturedSpacesCard } from './_components/featured-spaces-card'
import { FindSpaceCard } from './_components/find-space-card'
import { RotationTile } from './_components/rotation-tile'
import { SeatRadarTile, type SeatRadarSpace } from './_components/seat-radar-tile'
import { RateLastVisitTile, StudyRhythmTile } from './_components/study-rhythm-tile'

export const metadata: Metadata = {
  title: 'Dashboard',
  description:
    'Your Worq Seeker command center: active desk pass, live Metro Cebu seat radar, quick filtered launch, and your Space rotation.',
  openGraph: {
    title: 'Dashboard — Worq',
    description:
      'Your Worq Seeker command center: active desk pass, live Metro Cebu seat radar, quick filtered launch, and your Space rotation.',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Dashboard — Worq',
    description:
      'Your Worq Seeker command center: active desk pass, live Metro Cebu seat radar, quick filtered launch, and your Space rotation.',
  },
  other: {
    'page-type': 'software',
    'site-kind': 'software',
  },
}

export const viewport: Viewport = {
  themeColor: '#f8f9f3',
}

type SearchParams = Record<string, string | string[] | undefined>

// A hold is a reservation that is still active (GLOSSARY).
const HOLD_STATUSES = new Set(['pending_payment', 'reserved', 'occupied'])

/**
 * Seeker Workspace Command Center (STORY-04, STORY-09, STORY-10, STORY-16, STORY-17):
 * Asymmetric Bento layout answering three live questions at a glance:
 *   1. What do I need right now? (Active desk pass or intent-first quick launch)
 *   2. What's open right now? (Live Metro Cebu seat radar with real free-seat counts)
 *   3. Where do I usually go? (Your Rotation with live availability, inline rate-last-visit
 *      nudge, and personal study rhythm derived strictly from real reservation history)
 */
export default async function SeekerPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>
}) {
  const query = searchParams ? await searchParams : {}
  const reservationId =
    typeof query.reservation === 'string' ? query.reservation : undefined
  const confirmingCheckOut = query.checkout === '1'
  const checkOutError = query.error === 'check-out'

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, phone_number')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile) redirect('/login')

  // Fetch active hold, personal reservation history, and verified Spaces in parallel.
  const [hold, history, rawVerifiedSpaces] = await Promise.all([
    getMyReservation(supabase, reservationId),
    getReservationHistory(supabase, { shown: 20 }),
    searchVerifiedSpaces(supabase, {}),
  ])

  // Enrich verified Spaces with real cover photos, available/total unit counts, and
  // Host-updated freshness timestamps (D-051) using the existing shared helper.
  const verifiedSpaces = await attachDiscoverySpacePhotos(supabase, rawVerifiedSpaces)

  const hasHold = hold !== null && HOLD_STATUSES.has(hold.status)
  const showEndedHold = !hasHold && Boolean(reservationId) && hold !== null
  const historyItems = history?.items ?? []
  const hasHistory = historyItems.length > 0

  const nowManilaMinutes = getManilaMinutesFromDate(new Date())
  const openVerifiedSpaces = verifiedSpaces.filter((space) =>
    isSpaceOpenNow(space.opens_at, space.closes_at, nowManilaMinutes),
  )
  const openNowCount = openVerifiedSpaces.length
  const totalAvailableUnits = openVerifiedSpaces.reduce(
    (sum, space) => sum + (space.available_units ?? 0),
    0,
  )

  const toRadarSpace = (space: (typeof verifiedSpaces)[number]): SeatRadarSpace => {
    const isOpen = isSpaceOpenNow(space.opens_at, space.closes_at, nowManilaMinutes)
    const rawHours = formatOpeningHours(space.opens_at, space.closes_at)
    return {
      id: space.id,
      name: space.name,
      address: space.address,
      avatarUrl: space.avatar_url ?? null,
      isOpen,
      hoursLabel: rawHours === 'Open 24 hours' ? '24 hours' : rawHours,
      availableUnits:
        typeof space.available_units === 'number' ? space.available_units : null,
      totalUnits: typeof space.total_units === 'number' ? space.total_units : null,
      hostUpdatedAt: space.host_updated_at ?? null,
      avgOverall: space.avg_overall,
      reviewCount: space.review_count,
    }
  }

  // Top 4 currently open Spaces sorted by most available seats, then rating.
  const radarOpenSpaces = [...openVerifiedSpaces]
    .sort((a, b) => {
      const aFree = a.available_units ?? -1
      const bFree = b.available_units ?? -1
      if (bFree !== aFree) return bFree - aFree
      return (b.avg_overall ?? 0) - (a.avg_overall ?? 0)
    })
    .slice(0, 4)
    .map(toRadarSpace)

  // Top 4 highest-rated verified Spaces (preferring currently open on ties).
  const radarTopRatedSpaces = [...verifiedSpaces]
    .sort((a, b) => {
      const ratingDiff = (b.avg_overall ?? 0) - (a.avg_overall ?? 0)
      if (ratingDiff !== 0) return ratingDiff
      const aOpen = isSpaceOpenNow(a.opens_at, a.closes_at, nowManilaMinutes) ? 1 : 0
      const bOpen = isSpaceOpenNow(b.opens_at, b.closes_at, nowManilaMinutes) ? 1 : 0
      if (bOpen !== aOpen) return bOpen - aOpen
      return b.review_count - a.review_count
    })
    .slice(0, 4)
    .map(toRadarSpace)

  const verifiedById = new Map(verifiedSpaces.map((space) => [space.id, space]))
  const rotationSpaces = hasHistory
    ? buildRotationSpaces(historyItems, verifiedById, 3)
    : []

  const unreviewedVisits = historyItems.filter(
    (item) => item.checkedInAt !== null && item.reviewId === null,
  )
  const latestUnreviewed = unreviewedVisits[0] ?? null
  const studyRhythm = computeStudyRhythm(historyItems)

  // Starter showcase for brand-new Seekers (0 past visits).
  const starterSpaces = !hasHistory
    ? [...verifiedSpaces]
        .sort((a, b) => {
          const aOpen = isSpaceOpenNow(a.opens_at, a.closes_at, nowManilaMinutes) ? 1 : 0
          const bOpen = isSpaceOpenNow(b.opens_at, b.closes_at, nowManilaMinutes) ? 1 : 0
          if (bOpen !== aOpen) return bOpen - aOpen
          return (b.avg_overall ?? 0) - (a.avg_overall ?? 0)
        })
        .slice(0, 12)
    : []

  const firstName = profile.full_name?.trim().split(/\s+/)[0] || null

  return (
    <div className="wq-sk-page wrap">
      <div className="wq-sk-enter wq-sk-stack" data-enter>
        <header className="wq-sk-header">
          <div className="wq-sk-header__main">
            <p className="wq-sk-kicker">Seeker dashboard</p>
            <h1 className="wq-sk-title">
              {firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
            </h1>
            <p className="wq-sk-lead">
              {hasHold
                ? 'Your active seat pass is ready below alongside open Spaces across Metro Cebu.'
                : 'Find an open unit, scan Metro Cebu availability, or jump back into your usual rotation.'}
            </p>
          </div>
        </header>

        <SeekerBentoGrid className="wq-bento-grid">
          <BentoColumn className="wq-bento-col wq-bento-col--left">
            {/* Priority 1: Dynamic Context Card (Active Desk Pass OR Intent Quick-Launch) */}
            <BentoTile className="wq-bento-cell wq-bento-order-1">
              {hasHold ? (
                <CurrentHoldCard
                  hold={hold}
                  showEnded={false}
                  confirmingCheckOut={confirmingCheckOut}
                  checkOutError={checkOutError}
                />
              ) : (
                <div className="space-y-4">
                  {showEndedHold && (
                    <CurrentHoldCard
                      hold={hold}
                      showEnded
                      confirmingCheckOut={confirmingCheckOut}
                      checkOutError={checkOutError}
                    />
                  )}
                  <FindSpaceCard spaces={verifiedSpaces} />
                </div>
              )}
            </BentoTile>

            {/* Priority 3 (Returning Seekers): Your Rotation with live availability */}
            {hasHistory && (
              <BentoTile className="wq-bento-cell wq-bento-order-3">
                <RotationTile spaces={rotationSpaces} />
              </BentoTile>
            )}
          </BentoColumn>

          <BentoColumn className="wq-bento-col wq-bento-col--right">
            {/* Priority 2: Live Metro Cebu Seat Radar (always visible for all Seekers) */}
            <BentoTile className="wq-bento-cell wq-bento-order-2">
              <SeatRadarTile
                openSpaces={radarOpenSpaces}
                topRatedSpaces={radarTopRatedSpaces}
                openNowCount={openNowCount}
                totalVerifiedCount={verifiedSpaces.length}
                totalAvailableUnits={totalAvailableUnits}
              />
            </BentoTile>

            {/* Priority 4 (Returning Seekers with unreviewed check-ins): Rate Last Visit */}
            {hasHistory && latestUnreviewed && (
              <BentoTile className="wq-bento-cell wq-bento-order-4">
                <RateLastVisitTile
                  visit={latestUnreviewed}
                  unreviewedCount={unreviewedVisits.length}
                />
              </BentoTile>
            )}

            {/* Priority 5 (Returning Seekers): Personal Study Rhythm */}
            {hasHistory && (
              <BentoTile className="wq-bento-cell wq-bento-order-5">
                <StudyRhythmTile
                  rhythm={studyRhythm}
                  recentSessions={historyItems}
                  totalShown={historyItems.length}
                  hasMore={Boolean(history?.hasMore)}
                />
              </BentoTile>
            )}
          </BentoColumn>

          {/* Brand-new Seeker starter showcase */}
          {!hasHistory && (
            <BentoTile className="wq-bento-cell wq-bento-cell--full wq-bento-order-3">
              <FeaturedSpacesCard
                spaces={starterSpaces}
                totalCount={verifiedSpaces.length}
                openNowCount={openNowCount}
              />
            </BentoTile>
          )}
        </SeekerBentoGrid>
      </div>
    </div>
  )
}
