import Link from 'next/link'
import type { ReactNode } from 'react'

import type { Database } from '@/lib/supabase/database.types'
import { cn } from '@/lib/utils'

import { SpaceSubNav, type HostSpaceSection } from './space-sub-nav'

type SpaceStatus = Database['public']['Enums']['space_status']

interface SpaceWorkspaceHeaderProps {
  spaceId: string
  spaceName: string
  /** The breadcrumb's last item, such as "Check-in desk". */
  crumb: string
  current: HostSpaceSection
  title: ReactNode
  titleId: string
  /** A small label above the title (the Occupancy console keeps one). */
  kicker?: string
  /** Status badge or other inline marks beside the title. */
  badge?: ReactNode
  lead?: ReactNode
  /** A row under the lead, such as Occupancy's count and freshness chips. */
  meta?: ReactNode
  actions?: ReactNode
  /** compact: the smaller title most Space pages use; console: Occupancy's large one. */
  size?: 'compact' | 'console'
  /**
   * The Space's first gallery photo (getSpaceCoverUrl). It sits behind the breadcrumb, title
   * and actions under a deep pine scrim, as on the public Space profile. Without one the
   * banner keeps the deep pine ground.
   */
  coverUrl?: string | null
  /** Optional Space status so SpaceSubNav shows "Locked until Verified" on live ops (H5). */
  spaceStatus?: SpaceStatus
}

/**
 * The top of every `/host/spaces/[spaceId]/*` page (STORY-17): breadcrumb, title, actions and the
 * grouped section links, in that order on every page and screen size, so the page's own tool
 * (seat map, scanner, upload box, form) starts right under the links in the first screen. The
 * order and the compact title come from Luke's #496 redesign; the look is this portal's Worq kit.
 * The breadcrumb, title and actions sit on a dark photo banner; the section links stay on the
 * light ground under it, so their labels and the red Delete keep full contrast.
 */
export function SpaceWorkspaceHeader({
  spaceId,
  spaceName,
  crumb,
  current,
  title,
  titleId,
  kicker,
  badge,
  lead,
  meta,
  actions,
  size = 'compact',
  coverUrl,
  spaceStatus,
}: SpaceWorkspaceHeaderProps) {
  return (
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
              <li className="px-1 wrap-anywhere">{spaceName}</li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="wq-op-crumb__current px-1 font-medium">
                {crumb}
              </li>
            </ol>
          </nav>

          <div className="wq-hs-header">
            <div className="wq-hs-header__main">
              {kicker ? <p className="wq-hs-kicker">{kicker}</p> : null}
              <div className="flex flex-wrap items-center gap-3">
                <h1
                  id={titleId}
                  className={cn(
                    'wq-hs-title',
                    size === 'compact' && 'wq-hs-title--compact',
                  )}
                >
                  {title}
                </h1>
                {badge}
              </div>
              {lead ? <p className="wq-hs-lead">{lead}</p> : null}
              {meta}
            </div>
            {actions ? <div className="wq-hs-header__actions">{actions}</div> : null}
          </div>
        </div>
      </div>

      <SpaceSubNav spaceId={spaceId} current={current} spaceStatus={spaceStatus} />
    </div>
  )
}
