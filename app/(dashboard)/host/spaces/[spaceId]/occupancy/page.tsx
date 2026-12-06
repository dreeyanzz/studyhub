import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { LayoutGrid, QrCode } from 'lucide-react'

import { getSeatMap } from '@/lib/data/seat-map'
import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { SpaceSubNav } from '../_components/space-sub-nav'
import { OccupancyHeader } from './_components/occupancy-header'
import { OccupancyView } from './_components/occupancy-view'

export const metadata: Metadata = {
  title: 'Space Occupancy',
  description:
    'Monitor and update live seat states, active Seeker holds, and wait-window timers across your Worq Space.',
  openGraph: {
    title: 'Space Occupancy — Worq',
    description:
      'Monitor and update live seat states, active Seeker holds, and wait-window timers across your Worq Space.',
    type: 'website',
    images: ['/images/public-landing/share.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Space Occupancy — Worq',
    description:
      'Monitor and update live seat states, active Seeker holds, and wait-window timers across your Worq Space.',
    images: ['/images/public-landing/share.jpg'],
  },
  other: {
    'page-type': 'software',
    'site-kind': 'software',
  },
}

export const viewport: Viewport = {
  themeColor: '#f8f9f3',
}

/**
 * Server Component page for Host live occupancy control (STORY-12 design §3, STORY-17, FR-3.2, D-051).
 *
 * Checks authenticated Host session and loads the owner-scoped Space and seat map.
 * Unauthorized visitors or requests for non-existent spaces receive a 404 notFound().
 */
export default async function OccupancyPage({
  params,
}: {
  params: Promise<{ spaceId: string }>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?returnUrl=%2Fhost')
  }

  const { spaceId: rawSpaceId } = await params
  const spaceId = spaceIdSchema.safeParse(rawSpaceId)
  if (!spaceId.success) {
    notFound()
  }

  // Owner-scoped query so another Host or an Administrator cannot open this Space here (N13)
  const { data: space } = await supabase
    .from('spaces')
    .select('id, name')
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()

  if (!space) {
    notFound()
  }

  const zones = await getSeatMap(supabase, space.id)

  return (
    <>
      <section
        id="occupancy-overview"
        className="hero wq-op-hero wrap-anywhere"
        data-enter
        aria-labelledby="occupancy-page-title"
      >
        <div className="wrap wq-op-hero__wrap">
          <div className="hero-text grid gap-4">
            <OccupancyHeader space={space} zones={zones} />
            <SpaceSubNav spaceId={space.id} current="occupancy" />
          </div>
        </div>
      </section>

      <section
        id="occupancy-console"
        className="section wq-op-section wrap-anywhere"
        aria-labelledby="occupancy-console-heading"
      >
        <div className="wrap wq-op-section__wrap">
          <div className="wq-hs-section-head">
            <div className="space-y-0.5">
              <h2 id="occupancy-console-heading" className="wq-hs-section-title">
                Live seat map and unit controls
              </h2>
              <p className="text-[16px] text-pretty text-[#3c4d41]">
                Select any unit on the snap grid or switch to list view to update seat
                states quickly.
              </p>
            </div>
          </div>

          <OccupancyView space={space} initialZones={zones} />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-[14px] text-[#3c4d41]">
              Verify arriving Seekers at the front desk or edit this Space&apos;s snap
              grid layout.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/host/spaces/${space.id}/seat-map`}
                className="wq-hs-btn wq-hs-btn--outline"
              >
                <LayoutGrid
                  className="size-4 shrink-0 text-[#215c3f]"
                  aria-hidden="true"
                />
                Edit seat map
              </Link>
              <Link
                href={`/host/spaces/${space.id}/check-in`}
                className="wq-hs-btn wq-hs-btn--primary"
              >
                <QrCode className="size-4 shrink-0" aria-hidden="true" />
                Check-in desk
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
