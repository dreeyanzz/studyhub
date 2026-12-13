import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

import { statusBadges } from '@/app/(dashboard)/host/_components/space-status'
import { getSpaceCoverUrl } from '@/lib/data/space-cover'
import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { SpaceSubNav } from './_components/space-sub-nav'

function statusTone(status: string): 'verified' | 'pending' | 'attention' | 'neutral' {
  if (status === 'verified') return 'verified'
  if (status === 'pending') return 'pending'
  if (status === 'rejected' || status === 'taken_down') return 'attention'
  return 'neutral'
}

/**
 * Shared Space workspace shell for `/host/spaces/[spaceId]/*` (STORY-17, D-031, D-100).
 * Keeps the cover banner, breadcrumb, Space status, and `SpaceSubNav` mounted across
 * section navigations so only the tool panel below updates when switching tabs.
 */
export default async function HostSpaceWorkspaceLayout({
  children,
  params,
}: LayoutProps<'/host/spaces/[spaceId]'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?returnUrl=%2Fhost')
  }

  const spaceId = spaceIdSchema.safeParse((await params).spaceId)
  if (!spaceId.success) {
    notFound()
  }

  const { data: space } = await supabase
    .from('spaces')
    .select('id, name, status')
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()

  if (!space) {
    notFound()
  }

  const coverUrl = await getSpaceCoverUrl(supabase, space.id)
  const status = statusBadges[space.status]

  return (
    <section className="hero wq-op-hero wq-op-hero--workspace wrap-anywhere" data-enter>
      <div className="wrap wq-op-hero__wrap">
        <div className="wq-ws-head">
          <div className="wq-ws-banner" data-cover={coverUrl ? 'photo' : 'none'}>
            {coverUrl ? (
              // Decorative: the title names the Space, so the photo carries no alt text.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverUrl}
                alt=""
                aria-hidden="true"
                decoding="async"
                className="wq-ws-banner__photo"
              />
            ) : null}
            <span aria-hidden="true" className="wq-ws-banner__scrim" />

            <div className="wq-ws-banner__body">
              <nav aria-label="Breadcrumb">
                <ol className="wq-op-crumb">
                  <li>
                    <Link href="/host/spaces" className="wq-op-crumb__link">
                      Your Spaces
                    </Link>
                    <span aria-hidden="true"> /</span>
                  </li>
                  <li
                    aria-current="page"
                    className="wq-op-crumb__current px-1 font-medium wrap-anywhere"
                  >
                    {space.name}
                  </li>
                </ol>
              </nav>

              <div className="wq-hs-header">
                <div className="wq-hs-header__main">
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="wq-hs-title wq-hs-title--compact">{space.name}</h1>
                    <span className="wq-hs-status" data-tone={statusTone(space.status)}>
                      <span className="wq-hs-status-dot" aria-hidden="true" />
                      <span>{status.label}</span>
                    </span>
                  </div>
                </div>
                <div className="wq-hs-header__actions">
                  <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline">
                    <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                    <span>Back to Spaces</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <SpaceSubNav spaceId={space.id} />
        </div>

        {children}
      </div>
    </section>
  )
}
