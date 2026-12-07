import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, KeyRound, LayoutGrid, ScanLine } from 'lucide-react'

import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { SpaceWorkspaceHeader } from '../_components/space-workspace-header'
import { CheckInShell } from './_components/check-in-shell'

export const metadata: Metadata = {
  title: 'Check-In Desk',
  description:
    'Scan QR booking tokens or enter 12-character arrival codes to check Seekers into your Worq Space.',
  other: {
    'page-type': 'software',
    'site-kind': 'software',
  },
}

export const viewport: Viewport = {
  themeColor: '#f8f9f3',
}

/**
 * Host Check-in Portal page (`/host/spaces/[spaceId]/check-in`, STORY-10 design §3, STORY-17, D-060).
 *
 * Enforces signed-in session and Space ownership (`host_id = auth.uid()`) before rendering.
 * Malformed IDs, missing Spaces, or another Host's Space render `notFound()`.
 */
export default async function HostCheckInPage({
  params,
}: PageProps<'/host/spaces/[spaceId]/check-in'>) {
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

  const { data: space } = await supabase
    .from('spaces')
    .select('id, name')
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()

  if (!space) {
    notFound()
  }

  return (
    <section
      id="check-in-station"
      className="hero wq-op-hero wq-op-hero--workspace wrap-anywhere"
      data-enter
      aria-labelledby="checkin-page-title"
    >
      <div className="wrap wq-op-hero__wrap">
        <SpaceWorkspaceHeader
          spaceId={space.id}
          spaceName={space.name}
          crumb="Check-in desk"
          current="check-in"
          titleId="checkin-page-title"
          title={`${space.name} Check-in desk`}
          lead="Verify arrival booking codes scoped exclusively to this Space."
          actions={
            <>
              <Link
                href={`/host/spaces/${space.id}/occupancy`}
                className="wq-hs-btn wq-hs-btn--outline"
              >
                <LayoutGrid
                  className="size-4 shrink-0 text-[#215c3f]"
                  aria-hidden="true"
                />
                Occupancy
              </Link>
              <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline">
                <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                Back to Spaces
              </Link>
            </>
          }
        />

        <CheckInShell
          spaceId={space.id}
          spaceName={space.name}
          specifications={<StationSpecifications />}
        />
      </div>
    </section>
  )
}

/**
 * The check-in station's fixed design values, labelled as such so they don't read as live counts
 * (STORY-10 design §3: 12-character Crockford codes, D-060; the scanner's 200 ms detection loop in
 * camera-scanner.tsx). Hidden on phones, where the scanner needs the room.
 */
function StationSpecifications() {
  return (
    <section
      aria-labelledby="checkin-specs-heading"
      data-ui="checkin-specs"
      className="hidden gap-2.5 sm:grid"
    >
      <h2 id="checkin-specs-heading" className="wq-hs-kicker">
        Station specifications
      </h2>
      <dl className="grid grid-cols-2 gap-3">
        <div className="wq-hs-kpi">
          <dt className="wq-hs-kpi__head">
            <span className="wq-hs-kpi__label">Booking code</span>
            <KeyRound className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
          </dt>
          <dd className="wq-hs-kpi__val">12</dd>
          <dd className="wq-hs-kpi__meta">Crockford characters</dd>
        </div>
        <div className="wq-hs-kpi">
          <dt className="wq-hs-kpi__head">
            <span className="wq-hs-kpi__label">Scan rate</span>
            <ScanLine className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
          </dt>
          <dd className="wq-hs-kpi__val">200 ms</dd>
          <dd className="wq-hs-kpi__meta">Between camera reads</dd>
        </div>
      </dl>
      <p className="text-[13px] text-[#3c4d41]">
        Fixed by the check-in design, not live counts.
      </p>
    </section>
  )
}
