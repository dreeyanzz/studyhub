import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, Filter, ShieldCheck, Sparkles, Tag, Users } from 'lucide-react'

import { statusBadges } from '@/app/(dashboard)/host/_components/space-status'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { RollingMetric } from '../_components/host-spatial-grid'
import { SpaceSubNav } from '../_components/space-sub-nav'
import { TagForm } from './_components/tag-form'

export const metadata: Metadata = {
  title: 'Amenities & Tags',
  description:
    'Configure curated discovery filter tags and display-only custom tags for your Worq Space.',
  openGraph: {
    title: 'Amenities & Tags — Worq',
    description:
      'Configure curated discovery filter tags and display-only custom tags for your Worq Space.',
    type: 'website',
    images: ['/images/public-landing/share.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Amenities & Tags — Worq',
    description:
      'Configure curated discovery filter tags and display-only custom tags for your Worq Space.',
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

/**
 * The Host's tagging page: step H8 of the Host setup journey (STORY-08 design §3,
 * STORY-17, D-006). A malformed id, a missing Space and another Host's Space all get
 * the same not-found page, as on the edit page (STORY-05 design §1.3).
 */
export default async function SpaceTagsPage({
  params,
}: PageProps<'/host/spaces/[spaceId]/tags'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // The layout's check does not stop this page from rendering (see /host).
  if (!user) redirect('/login?returnUrl=%2Fhost')

  // A malformed id is never sent to Postgres (STORY-05 design §2.4).
  const spaceId = spaceIdSchema.safeParse((await params).spaceId)
  if (!spaceId.success) notFound()

  // Owner-scoped as well as by RLS, so one Host cannot open another Host's Space
  // here either.
  const { data: space } = await supabase
    .from('spaces')
    .select('id, name, status')
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()
  if (!space) notFound()

  const [catalogResult, curatedResult, customResult] = await Promise.all([
    supabase
      .from('curated_tags')
      .select('id, category, label, description')
      .order('category')
      .order('display_order'),
    supabase.from('space_curated_tags').select('tag_id').eq('space_id', space.id),
    supabase
      .from('space_custom_tags')
      .select('name')
      .eq('space_id', space.id)
      .order('created_at'),
  ])
  const loadFailed =
    Boolean(catalogResult.error || curatedResult.error || customResult.error) ||
    !catalogResult.data

  const status = statusBadges[space.status]
  const curatedIds = (curatedResult.data ?? []).map((row) => row.tag_id)
  const customNames = (customResult.data ?? []).map((row) => row.name)
  const catalogCount = (catalogResult.data ?? []).length

  return (
    <>
      <section
        id="tags-overview"
        className="hero wq-op-hero wq-st-hero wrap-anywhere"
        data-enter
        aria-labelledby="tags-page-title"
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
                  Amenities &amp; Tags
                </li>
              </ol>
            </nav>

            <div className="wq-hs-header">
              <div className="wq-hs-header__main">
                <p className="wq-hs-kicker">Space discovery tags</p>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 id="tags-page-title" className="wq-hs-title">
                    Space Amenities &amp; Tags
                  </h1>
                  <span className="wq-hs-status" data-tone={statusTone(space.status)}>
                    <span className="wq-hs-status-dot" aria-hidden="true" />
                    <span>{status.label}</span>
                  </span>
                </div>
                <p className="wq-hs-lead">
                  {space.name} · {curatedIds.length} curated filters across 4 categories
                  and {customNames.length} of 10 custom tags. Saving tags doesn&apos;t
                  change your Space&apos;s Verification status.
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

            <div data-ui="space-tags-summary" className="grid min-w-0 gap-3.5">
              <dl className="wq-hs-kpi-grid" aria-label="Space tag summary">
                <div className="wq-hs-kpi wq-hs-kpi--accent">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Curated filters</span>
                    <Filter
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">
                    <RollingMetric value={curatedIds.length} />
                  </dd>
                  <dd className="wq-hs-kpi__meta">Power Seeker search filters</dd>
                </div>

                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Categories</span>
                    <Tag className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                  </dt>
                  <dd className="wq-hs-kpi__val">
                    <RollingMetric value={4} />
                  </dd>
                  <dd className="wq-hs-kpi__meta">Wi-Fi, power, noise, AC</dd>
                </div>

                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Custom display tags</span>
                    <Sparkles
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">
                    <RollingMetric value={customNames.length} suffix="/10" />
                  </dd>
                  <dd className="wq-hs-kpi__meta">Shown on profile only</dd>
                </div>

                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Verification</span>
                    <ShieldCheck
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">Unchanged</dd>
                  <dd className="wq-hs-kpi__meta">Safe to update anytime</dd>
                </div>
              </dl>

              <div className="wq-hs-panel hidden gap-3 px-4 py-3.5 sm:grid sm:px-5 sm:py-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <span className="font-mono text-[13px] font-medium text-[#173c2d] tabular-nums">
                    Curated catalog selected: {curatedIds.length} / {catalogCount || 1}
                  </span>
                  <span className="font-mono text-[13px] text-[#3c4d41] tabular-nums">
                    Custom slots used: {customNames.length} / 10
                  </span>
                </div>
                <svg
                  viewBox="0 0 480 22"
                  preserveAspectRatio="none"
                  className="h-5.5 w-full overflow-hidden rounded-[8px] bg-[#eff4e8]"
                  role="img"
                  aria-label={`${curatedIds.length} curated tags selected and ${customNames.length} of 10 custom tags used`}
                >
                  <rect x="0" y="0" width="480" height="22" rx="8" fill="#eff4e8" />
                  {catalogCount > 0 && curatedIds.length > 0 ? (
                    <rect
                      x="0"
                      y="0"
                      width={(curatedIds.length / catalogCount) * 320}
                      height="22"
                      fill="#215c3f"
                    />
                  ) : null}
                  {customNames.length > 0 ? (
                    <rect
                      x="320"
                      y="0"
                      width={(customNames.length / 10) * 160}
                      height="22"
                      fill="#b79248"
                    />
                  ) : null}
                </svg>
              </div>
            </div>

            <SpaceSubNav spaceId={space.id} current="tags" />
          </div>
        </div>
      </section>

      <section
        id="tags-workspace"
        className="section wq-st-section wq-st-section--2h wrap-anywhere"
        aria-labelledby={loadFailed ? undefined : 'curated-tags-heading'}
      >
        <div className="wrap wq-st-section__wrap">
          {loadFailed ? (
            // Never the raw Supabase error (STORY-05 design §4.2).
            <Alert
              variant="destructive"
              className="rounded-[14px] border border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12] shadow-none"
            >
              <AlertDescription className="text-[15px] font-medium text-[#7a1a12]">
                We could not load this Space&apos;s tags. Refresh the page to try again.
              </AlertDescription>
            </Alert>
          ) : (
            <TagForm
              spaceId={space.id}
              catalog={catalogResult.data ?? []}
              initialCuratedTagIds={curatedIds}
              initialCustomTagNames={customNames}
            />
          )}
        </div>
      </section>
    </>
  )
}
