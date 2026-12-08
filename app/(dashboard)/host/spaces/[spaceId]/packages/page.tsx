import { ArrowLeft, Clock, Receipt, ShieldCheck } from 'lucide-react'
import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { statusBadges } from '@/app/(dashboard)/host/_components/space-status'
import { getSpacePackages } from '@/lib/data/packages'
import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { RollingMetric } from '../_components/host-spatial-grid'
import { SpaceWorkspaceHeader } from '../_components/space-workspace-header'
import { PackagesEditor } from './_components/packages-editor'

export const metadata: Metadata = {
  title: 'Rates & Packages',
  description:
    'Configure custom stay packages, duration limits, and overtime rates for your Worq Space.',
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

export default async function SpacePackagesPage({
  params,
}: {
  params: Promise<{ spaceId: string }>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?returnUrl=%2Fhost')

  const spaceId = spaceIdSchema.safeParse((await params).spaceId)
  if (!spaceId.success) notFound()

  const { data: space } = await supabase
    .from('spaces')
    .select('id, name, status')
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()
  if (!space) notFound()

  const overview = await getSpacePackages(supabase, space.id)
  const status = statusBadges[space.status]

  return (
    <>
      <section
        id="packages-overview"
        className="hero wq-op-hero wq-op-hero--workspace wrap-anywhere"
        data-enter
        aria-labelledby="packages-page-title"
      >
        <div className="wrap wq-op-hero__wrap">
          <div className="hero-text grid gap-3.5">
            <SpaceWorkspaceHeader
              spaceId={space.id}
              spaceName={space.name}
              crumb="Rates & Packages"
              current="packages"
              titleId="packages-page-title"
              title="Rates & Packages"
              badge={
                <span className="wq-hs-status" data-tone={statusTone(space.status)}>
                  <span className="wq-hs-status-dot" aria-hidden="true" />
                  <span>{status.label}</span>
                </span>
              }
              lead={
                <>
                  {space.name} · Publish your seating passes and overtime policy. Seekers
                  pick a package as their booking basis, and their stay countdown begins
                  upon QR check-in.
                </>
              }
              actions={
                <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline">
                  <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                  <span>Back to Spaces</span>
                </Link>
              }
            />

            <dl className="wq-hs-kpi-grid" aria-label="Space package summary">
              <div className="wq-hs-kpi wq-hs-kpi--accent">
                <dt className="wq-hs-kpi__head">
                  <span className="wq-hs-kpi__label">Active packages</span>
                  <Receipt
                    className="size-4 shrink-0 text-[#215c3f]"
                    aria-hidden="true"
                  />
                </dt>
                <dd className="wq-hs-kpi__val">
                  <RollingMetric value={overview.packages.length} />
                </dd>
                <dd className="wq-hs-kpi__meta">Shown on Space profile</dd>
              </div>

              <div className="wq-hs-kpi">
                <dt className="wq-hs-kpi__head">
                  <span className="wq-hs-kpi__label">Overtime rate</span>
                  <Clock className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                </dt>
                <dd className="wq-hs-kpi__val">
                  ₱{overview.overtimeRatePhp.toLocaleString()}/hr
                </dd>
                <dd className="wq-hs-kpi__meta">After 5-min grace period</dd>
              </div>

              <div className="wq-hs-kpi">
                <dt className="wq-hs-kpi__head">
                  <span className="wq-hs-kpi__label">Open-time seating</span>
                  <ShieldCheck
                    className="size-4 shrink-0 text-[#215c3f]"
                    aria-hidden="true"
                  />
                </dt>
                <dd className="wq-hs-kpi__val">
                  {overview.allowsOpenTime
                    ? `₱${(overview.openTimeRatePhp ?? overview.overtimeRatePhp).toLocaleString()}/hr`
                    : 'Off'}
                </dd>
                <dd className="wq-hs-kpi__meta">
                  {overview.allowsOpenTime
                    ? 'Pay-as-you-stay enabled'
                    : 'Fixed passes only'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section
        id="packages-workspace"
        className="section wq-st-section wq-st-section--2h wrap-anywhere"
      >
        <div className="wrap wq-st-section__wrap">
          <PackagesEditor
            spaceId={space.id}
            initialOvertimeRatePhp={overview.overtimeRatePhp}
            initialAllowsOpenTime={overview.allowsOpenTime}
            initialOpenTimeRatePhp={overview.openTimeRatePhp}
            initialPackages={overview.packages}
          />
        </div>
      </section>
    </>
  )
}
