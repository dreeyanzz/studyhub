import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Search } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { getReservationHistory } from '@/lib/data/history'
import { getMyReservation } from '@/lib/data/reservations'
import {
  getManilaMinutesFromDate,
  isSpaceOpenNow,
  searchVerifiedSpaces,
} from '@/lib/data/spaces'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'

import { CurrentHoldCard } from './_components/current-hold-card'
import { FeaturedSpacesCard } from './_components/featured-spaces-card'
import { FindSpaceCard } from './_components/find-space-card'
import { SeekerHistoryDialog } from './_components/seeker-history-dialog'
import { SeekerProfileDialog } from './_components/seeker-profile-dialog'

type SearchParams = Record<string, string | string[] | undefined>

// A hold is a reservation that is still active (GLOSSARY).
const HOLD_STATUSES = new Set(['pending_payment', 'reserved', 'occupied'])

/**
 * Streamlined Seeker Dashboard (STORY-04, STORY-09, STORY-10, STORY-16, STORY-17):
 * Surfaces only Seeker-relevant operational content on entry — active seat hold,
 * instant Metro Cebu map discovery, and full-width verified study hubs — while keeping
 * Profile Details and Reservation History + one-click Re-booking in clean floating dialogs.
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

  // Fetch active hold, reservation history, and verified Spaces in parallel.
  const [hold, history, verifiedSpaces] = await Promise.all([
    getMyReservation(supabase, reservationId),
    getReservationHistory(supabase, { shown: 20 }),
    searchVerifiedSpaces(supabase, {}),
  ])

  const hasHold = hold !== null && HOLD_STATUSES.has(hold.status)
  const historyItems = history?.items ?? []

  const nowManilaMinutes = getManilaMinutesFromDate(new Date())
  const openNowCount = verifiedSpaces.filter((space) =>
    isSpaceOpenNow(space.opens_at, space.closes_at, nowManilaMinutes),
  ).length

  // Prioritize currently open Spaces first, then attach cover photos for top 6.
  const rankedSpaces = [...verifiedSpaces]
    .sort((a, b) => {
      const aOpen = isSpaceOpenNow(a.opens_at, a.closes_at, nowManilaMinutes) ? 1 : 0
      const bOpen = isSpaceOpenNow(b.opens_at, b.closes_at, nowManilaMinutes) ? 1 : 0
      if (aOpen !== bOpen) return bOpen - aOpen
      return (b.avg_overall ?? 0) - (a.avg_overall ?? 0)
    })
    .slice(0, 6)

  const featuredSpaces = await Promise.all(
    rankedSpaces.map(async (space) => {
      try {
        const { data: files } = await supabase.storage
          .from('space-photos')
          .list(space.id, {
            limit: 2,
            sortBy: { column: 'created_at', order: 'asc' },
          })
        const firstPhoto = (files ?? []).find((f) => f.name && !f.name.startsWith('.'))
        if (!firstPhoto) return { ...space, cover_photo_url: null }
        const coverUrl = supabase.storage
          .from('space-photos')
          .getPublicUrl(`${space.id}/${firstPhoto.name}`).data.publicUrl
        return { ...space, cover_photo_url: coverUrl }
      } catch {
        return { ...space, cover_photo_url: null }
      }
    }),
  )

  const firstName = profile.full_name?.trim().split(/\s+/)[0] || null

  return (
    <div className="space-y-7 wrap-anywhere">
      {/* 1. Focused Command Header with Quick Modal Triggers */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border/80 pb-5">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-primary/20 bg-card px-3.5 py-1 text-xs font-semibold wrap-anywhere text-foreground shadow-2xs">
              <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
              <span>Seeker Portal{firstName ? ` · Welcome back, ${firstName}` : ''}</span>
            </p>
            <span className="inline-flex items-center rounded-full border border-border bg-surface-subtle px-3 py-1 font-mono text-xs font-semibold text-foreground">
              {openNowCount} open right now
            </span>
          </div>
          <h1 className="font-heading text-3xl font-bold tracking-[-0.03em] wrap-anywhere text-foreground sm:text-4xl">
            Seeker Dashboard
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Hold an open study seat right away, jump straight to past hubs, or explore
            verified spaces across Metro Cebu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SeekerHistoryDialog items={historyItems} hasMore={history?.hasMore ?? false} />
          <SeekerProfileDialog
            profile={profile}
            email={user.email ?? null}
            triggerLabel="Profile details"
            variant="surface"
          />
          <Link
            href="/spaces"
            className={cn(
              buttonVariants({ variant: 'default' }),
              'h-auto min-h-12 max-w-full min-w-12 rounded-xl bg-gradient-to-r from-primary to-forest-mid px-5 py-2.5 font-semibold whitespace-normal text-white shadow-sm hover:from-primary-hover hover:to-forest-deep',
            )}
          >
            <Search aria-hidden="true" className="size-4" />
            <span>Explore map</span>
          </Link>
        </div>
      </header>

      {/* 2. Primary Functional Workspace: Active Seat Hold OR Quick Discovery Hero */}
      <div className="space-y-6">
        <CurrentHoldCard
          hold={hold}
          showEnded={Boolean(reservationId)}
          confirmingCheckOut={confirmingCheckOut}
          checkOutError={checkOutError}
        />

        {!hasHold && <FindSpaceCard />}

        {/* 3. Full-Width Verified Study Hub Grid */}
        <FeaturedSpacesCard
          spaces={featuredSpaces}
          totalCount={verifiedSpaces.length}
          openNowCount={openNowCount}
        />
      </div>
    </div>
  )
}
