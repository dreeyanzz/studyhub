import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  KeyRound,
  LayoutGrid,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react'

import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { RollingMetric } from '../_components/host-spatial-grid'
import { SpaceSubNav } from '../_components/space-sub-nav'
import { CheckInShell } from './_components/check-in-shell'

export const metadata: Metadata = {
  title: 'Check-In Desk',
  description:
    'Scan QR booking tokens or enter 12-character arrival codes to check Seekers into your Worq Space.',
  openGraph: {
    title: 'Check-In Desk — Worq',
    description:
      'Scan QR booking tokens or enter 12-character arrival codes to check Seekers into your Worq Space.',
    type: 'website',
    images: ['/images/public-landing/share.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Check-In Desk — Worq',
    description:
      'Scan QR booking tokens or enter 12-character arrival codes to check Seekers into your Worq Space.',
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

const OUTCOME_GUIDE = [
  {
    code: 'C1',
    title: 'Checked in',
    tone: 'verified' as const,
    icon: CheckCircle2,
    body: 'Valid token confirmed. The Reserved unit switches to Occupied immediately under this Space so your seat map stays accurate.',
  },
  {
    code: 'C2',
    title: 'Wait window lapsed',
    tone: 'pending' as const,
    icon: Clock,
    body: 'Arrival window expired before scan. The unit returns to Available automatically and the sandbox reservation fee is forfeited.',
  },
  {
    code: 'C3',
    title: 'Already checked in',
    tone: 'pending' as const,
    icon: AlertTriangle,
    body: 'Token redeemed earlier. No duplicate update runs and the unit remains Occupied.',
  },
  {
    code: 'C4',
    title: 'Reservation cancelled',
    tone: 'pending' as const,
    icon: AlertTriangle,
    body: 'Cancelled before arrival. Ask the Seeker to place a fresh hold on an Available unit.',
  },
  {
    code: 'C5',
    title: 'Wrong Space',
    tone: 'attention' as const,
    icon: ShieldAlert,
    body: 'Different Space code. Nothing changes in your seat map because check-in RPCs enforce strict host ownership.',
  },
  {
    code: 'C6',
    title: 'Invalid booking token',
    tone: 'attention' as const,
    icon: XCircle,
    body: 'No active reservation matches that 12-character code. Re-scan the QR pass or verify mistyped letters and digits.',
  },
] as const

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
    <>
      <section
        id="check-in-station"
        className="hero wq-op-hero wrap-anywhere"
        data-enter
        aria-labelledby="checkin-page-title"
      >
        <div className="wrap wq-op-hero__wrap">
          <div className="hero-text grid gap-3.5">
            <nav aria-label="Breadcrumb">
              <ol className="wq-op-crumb">
                <li>
                  <Link href="/host/spaces" className="wq-op-crumb__link">
                    Your Spaces
                  </Link>
                  <span aria-hidden="true"> /</span>
                </li>
                <li className="px-1 wrap-anywhere">{space.name}</li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="px-1 font-medium text-[#173c2d]">
                  Check-in desk
                </li>
              </ol>
            </nav>

            <SpaceSubNav spaceId={space.id} current="check-in" />

            <div className="wq-op-checkin-split pt-1">
              <div className="grid gap-4">
                <div className="wq-hs-header__main">
                  <p className="wq-hs-kicker">Front-desk arrival station</p>
                  <h1 id="checkin-page-title" className="wq-hs-title">
                    {space.name} Check-in desk
                  </h1>
                  <p className="wq-hs-lead">
                    Verify arrival booking tokens scoped exclusively to this Space so each
                    arriving Seeker moves from Reserved to Occupied in one step.
                  </p>
                </div>

                <div className="wq-hs-header__actions hidden sm:flex">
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
                </div>

                <dl
                  data-ui="checkin-specs"
                  className="hidden grid-cols-3 gap-3 sm:grid"
                  aria-label="Check-in station specifications"
                >
                  <div className="wq-hs-kpi wq-hs-kpi--accent">
                    <dt className="wq-hs-kpi__head">
                      <span className="wq-hs-kpi__label">Token code</span>
                      <KeyRound
                        className="size-4 shrink-0 text-[#215c3f]"
                        aria-hidden="true"
                      />
                    </dt>
                    <dd className="wq-hs-kpi__val">
                      <RollingMetric value={12} />
                    </dd>
                    <dd className="wq-hs-kpi__meta">Crockford chars</dd>
                  </div>
                  <div className="wq-hs-kpi">
                    <dt className="wq-hs-kpi__head">
                      <span className="wq-hs-kpi__label">Outcomes</span>
                      <ShieldCheck
                        className="size-4 shrink-0 text-[#215c3f]"
                        aria-hidden="true"
                      />
                    </dt>
                    <dd className="wq-hs-kpi__val">
                      <RollingMetric value={6} />
                    </dd>
                    <dd className="wq-hs-kpi__meta">Space-scoped</dd>
                  </div>
                  <div className="wq-hs-kpi">
                    <dt className="wq-hs-kpi__head">
                      <span className="wq-hs-kpi__label">Scan rate</span>
                      <ScanLine
                        className="size-4 shrink-0 text-[#215c3f]"
                        aria-hidden="true"
                      />
                    </dt>
                    <dd className="wq-hs-kpi__val">
                      <RollingMetric value={200} suffix="ms" />
                    </dd>
                    <dd className="wq-hs-kpi__meta">Auto-submit</dd>
                  </div>
                </dl>
              </div>

              <CheckInShell spaceId={space.id} spaceName={space.name} />
            </div>
          </div>
        </div>
      </section>

      <section
        id="check-in-outcomes"
        className="section wq-op-section wrap-anywhere"
        aria-labelledby="checkin-outcomes-heading"
      >
        <div className="wrap wq-op-section__wrap">
          <div className="wq-hs-section-head">
            <div className="space-y-1">
              <h2 id="checkin-outcomes-heading" className="wq-hs-section-title">
                Front-desk verification outcomes
              </h2>
              <p className="text-[16px] text-pretty text-[#3c4d41]">
                Every QR scan or manual booking token submission returns one of these six
                clear results while keeping personal Seeker details private.
              </p>
            </div>
          </div>

          <div data-ui="checkin-outcomes" className="wq-op-outcomes-grid">
            {OUTCOME_GUIDE.map((item) => {
              const Icon = item.icon
              return (
                <article key={item.code} className="wq-hs-panel flex flex-col gap-3 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="wq-hs-status" data-tone={item.tone}>
                      <span className="wq-hs-status-dot" aria-hidden="true" />
                      <span>{item.title}</span>
                    </span>
                    <Icon className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                  </div>
                  <p className="text-[15px] leading-relaxed text-[#3c4d41]">
                    {item.body}
                  </p>
                </article>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-[14px] text-[#3c4d41]">
              Jump back to live seat controls once an arriving Seeker is checked in.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/host/spaces/${space.id}/occupancy`}
                className="wq-hs-btn wq-hs-btn--primary"
              >
                <LayoutGrid className="size-4 shrink-0" aria-hidden="true" />
                Occupancy
              </Link>
              <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline">
                <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                Back to Spaces
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
