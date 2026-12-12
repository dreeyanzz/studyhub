import { Clock, Receipt, ShieldCheck } from 'lucide-react'
import type { Metadata, Viewport } from 'next'
import { notFound, redirect } from 'next/navigation'

import { getSpacePackages } from '@/lib/data/packages'
import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { RollingMetric } from '../_components/host-spatial-grid'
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

  return (
    <section
      id="packages-overview"
      aria-labelledby="packages-page-title"
      className="grid gap-6"
    >
      <div className="wq-hs-section-head">
        <div className="space-y-1">
          <h2 id="packages-page-title" className="wq-hs-section-title">
            Rates &amp; Packages
          </h2>
          <p className="text-[15px] text-pretty text-[#3c4d41]">
            Publish your seating passes and overtime policy. Seekers pick a package as
            their booking basis, and their stay countdown begins upon QR check-in.
          </p>
        </div>
      </div>

      <dl className="wq-hs-kpi-grid" aria-label="Space package summary">
        <div className="wq-hs-kpi wq-hs-kpi--accent">
          <dt className="wq-hs-kpi__head">
            <span className="wq-hs-kpi__label">Active packages</span>
            <Receipt className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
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
            <ShieldCheck className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
          </dt>
          <dd className="wq-hs-kpi__val">
            {overview.allowsOpenTime
              ? `₱${(overview.openTimeRatePhp ?? overview.overtimeRatePhp).toLocaleString()}/hr`
              : 'Off'}
          </dd>
          <dd className="wq-hs-kpi__meta">
            {overview.allowsOpenTime ? 'Pay-as-you-stay enabled' : 'Fixed passes only'}
          </dd>
        </div>
      </dl>

      <div id="packages-workspace">
        <PackagesEditor
          spaceId={space.id}
          initialOvertimeRatePhp={overview.overtimeRatePhp}
          initialAllowsOpenTime={overview.allowsOpenTime}
          initialOpenTimeRatePhp={overview.openTimeRatePhp}
          initialPackages={overview.packages}
        />
      </div>
    </section>
  )
}
