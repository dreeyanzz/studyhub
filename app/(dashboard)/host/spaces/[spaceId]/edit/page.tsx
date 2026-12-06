import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, Clock, Hourglass, MapPin, ShieldCheck, Users } from 'lucide-react'

import { SpaceForm } from '@/app/(dashboard)/host/_components/space-form'
import { statusBadges } from '@/app/(dashboard)/host/_components/space-status'
import { updateSpace } from '@/app/(dashboard)/host/actions'
import { formatOpeningHours } from '@/lib/space/format'
import { createClient } from '@/lib/supabase/server'
import { parseIntervalToMinutes } from '@/lib/validation/reservation'
import { spaceIdSchema } from '@/lib/validation/space'

import { RollingMetric } from '../_components/host-spatial-grid'
import { SpaceSubNav } from '../_components/space-sub-nav'

export const metadata: Metadata = {
  title: 'Edit Space',
  description:
    'Update your Worq Space identity, daily operating hours, wait window limit, pricing tier, and map pin.',
  openGraph: {
    title: 'Edit Space — Worq',
    description:
      'Update your Worq Space identity, daily operating hours, wait window limit, pricing tier, and map pin.',
    type: 'website',
    images: ['/images/public-landing/share.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Edit Space — Worq',
    description:
      'Update your Worq Space identity, daily operating hours, wait window limit, pricing tier, and map pin.',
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

function statusTone(status: string): 'verified' | 'pending' | 'attention' | 'neutral' {
  if (status === 'verified') return 'verified'
  if (status === 'pending') return 'pending'
  if (status === 'rejected' || status === 'taken_down') return 'attention'
  return 'neutral'
}

const PRICE_TIER_LABELS: Record<string, string> = {
  free: 'Free',
  budget: 'Budget',
  standard: 'Standard',
  premium: 'Premium',
}

/**
 * Edit one of the signed-in Host's own Spaces (STORY-05 design §1.3 and §3.1, STORY-17).
 * A malformed id, a missing Space and another Host's Space all get the same not-found
 * page, so the page never confirms that someone else's Space exists.
 */
export default async function EditSpacePage({
  params,
}: PageProps<'/host/spaces/[spaceId]/edit'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // The layout's check does not stop this page from rendering (see /host).
  if (!user) redirect('/login?returnUrl=%2Fhost')

  // A malformed id is never sent to Postgres (design §2.4).
  const spaceId = spaceIdSchema.safeParse((await params).spaceId)
  if (!spaceId.success) notFound()

  // Owner-scoped as well as by RLS, so one Host cannot open another Host's Space
  // here either.
  const { data: space } = await supabase
    .from('spaces')
    .select(
      'id, name, description, address, opens_at, closes_at, max_wait_window, latitude, longitude, price_tier, status',
    )
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()
  if (!space) notFound()

  const status = statusBadges[space.status]
  const waitMinutes = parseIntervalToMinutes(space.max_wait_window)
  const hasPin = space.latitude !== null && space.longitude !== null
  const hoursLabel = formatOpeningHours(space.opens_at, space.closes_at)
  const tierLabel = PRICE_TIER_LABELS[space.price_tier] ?? space.price_tier
  const configuredFields = [
    Boolean(space.name),
    Boolean(space.address),
    Boolean(space.description),
    Boolean(space.opens_at && space.closes_at),
    hasPin,
  ].filter(Boolean).length

  return (
    <>
      <section
        id="edit-overview"
        className="hero wq-op-hero wq-st-hero wrap-anywhere"
        data-enter
        aria-labelledby="edit-page-title"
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
                <li className="wrap-anywhere">{space.name}</li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="font-medium text-[#173c2d]">
                  Edit details
                </li>
              </ol>
            </nav>

            <div className="wq-hs-header">
              <div className="wq-hs-header__main">
                <p className="wq-hs-kicker">Space settings</p>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 id="edit-page-title" className="wq-hs-title">
                    Edit Space
                  </h1>
                  <span className="wq-hs-status" data-tone={statusTone(space.status)}>
                    <span className="wq-hs-status-dot" aria-hidden="true" />
                    <span>{status.label}</span>
                  </span>
                </div>
                {/* V6 and V4 (STORY-20 design §3, D-079). The form also warns before such a
                    save, and this line says it even without JavaScript. */}
                <p className="wq-hs-lead">
                  {space.name} ·{' '}
                  {hoursLabel.startsWith('Open') ? hoursLabel : `Open ${hoursLabel}`} with
                  a {waitMinutes} min wait window.{' '}
                  {space.status === 'verified'
                    ? "Changing this Space's name, address, or map pin sends it back to Pending verification. Other edits keep it Verified."
                    : "Saving changes doesn't change its Verification status."}
                </p>
              </div>

              <div className="wq-hs-header__actions">
                <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline">
                  <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                  <span>Back to Spaces</span>
                </Link>
                <Link
                  href={`/host/spaces/${space.id}/occupancy`}
                  className="wq-hs-btn wq-hs-btn--primary"
                >
                  <Users className="size-4 shrink-0" aria-hidden="true" />
                  <span>Open occupancy</span>
                </Link>
              </div>
            </div>

            <div data-ui="space-settings-summary" className="grid min-w-0 gap-3.5">
              <dl
                className="wq-hs-kpi-grid"
                aria-label="Current Space configuration summary"
              >
                <div className="wq-hs-kpi wq-hs-kpi--accent">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Verification</span>
                    <ShieldCheck
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">{status.label}</dd>
                  <dd className="wq-hs-kpi__meta">
                    {space.status === 'verified'
                      ? 'Identity edits re-verify'
                      : 'Edits keep current status'}
                  </dd>
                </div>

                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Daily hours</span>
                    <Clock
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">{hoursLabel}</dd>
                  <dd className="wq-hs-kpi__meta">Applies every day</dd>
                </div>

                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Wait window limit</span>
                    <Hourglass
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">
                    <RollingMetric value={waitMinutes} suffix={'\u00a0min'} />
                  </dd>
                  <dd className="wq-hs-kpi__meta">Max Seeker travel hold</dd>
                </div>

                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Pin and pricing</span>
                    <MapPin
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">{tierLabel}</dd>
                  <dd className="wq-hs-kpi__meta">
                    {hasPin ? 'Map pin placed' : 'No map pin set'}
                  </dd>
                </div>
              </dl>

              <div className="wq-hs-panel hidden gap-3 px-4 py-3.5 sm:grid sm:px-5 sm:py-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <span className="font-mono text-[13px] font-medium text-[#173c2d] tabular-nums">
                    Profile fields configured: {configuredFields} / 5
                  </span>
                  <span className="font-mono text-[13px] text-[#3c4d41]">
                    Identity · Hours · Wait limit · {tierLabel} tier ·{' '}
                    {hasPin ? 'Pin active' : 'No pin'}
                  </span>
                </div>
                <svg
                  viewBox="0 0 480 22"
                  preserveAspectRatio="none"
                  className="h-5.5 w-full overflow-hidden rounded-[8px] bg-[#eff4e8]"
                  role="img"
                  aria-label={`${configuredFields} of 5 Space configuration fields completed`}
                >
                  <rect x="0" y="0" width="480" height="22" rx="8" fill="#eff4e8" />
                  <rect
                    x="0"
                    y="0"
                    width={(configuredFields / 5) * 480}
                    height="22"
                    rx="8"
                    fill="#215c3f"
                  />
                </svg>
              </div>
            </div>

            <SpaceSubNav spaceId={space.id} current="edit" />
          </div>
        </div>
      </section>

      <section
        id="edit-workspace"
        className="section wq-st-section wq-st-section--2h wrap-anywhere"
        aria-labelledby="edit-workspace-heading"
      >
        <div className="wrap wq-st-section__wrap">
          <div className="wq-hs-section-head">
            <div className="space-y-1">
              <h2 id="edit-workspace-heading" className="wq-hs-section-title">
                Space details, schedule, and location pin
              </h2>
              <p className="hidden text-[16px] text-pretty text-[#3c4d41] sm:block">
                Keep your Space profile accurate for Seekers browsing the discovery map.
              </p>
            </div>
          </div>

          <SpaceForm
            mode="edit"
            action={updateSpace}
            spaceId={space.id}
            spaceStatus={space.status}
            initialValues={{
              name: space.name,
              description: space.description ?? '',
              address: space.address,
              // Postgres returns HH:mm:ss, and a time input takes HH:mm.
              opensAt: space.opens_at.slice(0, 5),
              closesAt: space.closes_at.slice(0, 5),
              maxWaitWindowMinutes: String(waitMinutes),
              // A Space with no pin shows two empty fields (STORY-08 design §3).
              latitude: space.latitude === null ? '' : String(space.latitude),
              longitude: space.longitude === null ? '' : String(space.longitude),
              priceTier: space.price_tier,
            }}
          />
        </div>
      </section>
    </>
  )
}
