import type { ReactNode } from 'react'
import Link from 'next/link'

import { statusBadges } from '@/app/(dashboard)/host/_components/space-status'
import { Badge } from '@/components/ui/badge'
import type { Database } from '@/lib/supabase/database.types'

import { SpaceSubNav, type HostSpaceSection } from './space-sub-nav'

type SpaceStatus = Database['public']['Enums']['space_status']

interface SpaceWorkspaceHeaderProps {
  spaceId: string
  spaceName: string
  sectionTitle: string
  sectionDescription?: string
  current: HostSpaceSection
  status?: SpaceStatus
  actions?: ReactNode
}

/**
 * Unified header + hairline tab strip for all `/host/spaces/[spaceId]/*` workspaces.
 * Preserves 48x48px breadcrumb touch targets (SRS §3.2.2) and the Operate-mode scale.
 */
export function SpaceWorkspaceHeader({
  spaceId,
  spaceName,
  sectionTitle,
  sectionDescription,
  current,
  status,
  actions,
}: SpaceWorkspaceHeaderProps) {
  const statusBadge = status ? statusBadges[status] : null

  return (
    <div className="space-y-4">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
          <li>
            <Link
              href="/host"
              className="inline-flex min-h-12 min-w-12 items-center underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            >
              Your Spaces
            </Link>
            <span aria-hidden="true" className="ml-1">
              /
            </span>
          </li>
          <li className="wrap-anywhere text-foreground/80">
            {spaceName}
            <span aria-hidden="true" className="ml-1 text-muted-foreground">
              /
            </span>
          </li>
          <li aria-current="page" className="font-medium text-foreground">
            {sectionTitle}
          </li>
        </ol>
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-heading text-2xl font-medium tracking-[-0.03em] wrap-anywhere text-foreground sm:text-3xl">
              {spaceName}
            </h1>
            {statusBadge ? (
              <Badge
                variant={statusBadge.variant}
                className="rounded-md px-2 py-0.5 text-xs font-medium"
              >
                {statusBadge.label}
              </Badge>
            ) : null}
          </div>
          {sectionDescription ? (
            <p className="max-w-2xl text-sm text-muted-foreground">
              {sectionDescription}
            </p>
          ) : null}
        </div>

        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>

      <SpaceSubNav spaceId={spaceId} current={current} />
    </div>
  )
}
