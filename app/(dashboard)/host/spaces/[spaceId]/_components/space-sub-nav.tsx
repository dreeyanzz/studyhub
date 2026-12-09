'use client'

import Link from 'next/link'
import { LayoutGroup, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import {
  Camera,
  LayoutGrid,
  Lock,
  Pencil,
  QrCode,
  Receipt,
  Tag,
  Trash2,
  Users,
  type LucideIcon,
} from 'lucide-react'

import { HOST_INDICATOR_SPRING } from '@/app/(dashboard)/host/_components/host-motion'
import type { Database } from '@/lib/supabase/database.types'
import { cn } from '@/lib/utils'

type SpaceStatus = Database['public']['Enums']['space_status']

export type HostSpaceSection =
  | 'occupancy'
  | 'check-in'
  | 'seat-map'
  | 'edit'
  | 'packages'
  | 'photos'
  | 'tags'
  | 'delete'

type SectionItem = {
  key: HostSpaceSection
  label: string
  srSuffix?: string
  icon: LucideIcon
  danger?: boolean
}

const LIVE_OPS_SECTIONS: ReadonlyArray<SectionItem> = [
  { key: 'occupancy', label: 'Occupancy', icon: Users },
  { key: 'check-in', label: 'Check-in', srSuffix: ' desk', icon: QrCode },
  { key: 'seat-map', label: 'Seat map', icon: LayoutGrid },
]

const SETTINGS_SECTIONS: ReadonlyArray<SectionItem> = [
  { key: 'edit', label: 'Edit details', icon: Pencil },
  { key: 'packages', label: 'Rates', icon: Receipt },
  { key: 'photos', label: 'Photos', icon: Camera },
  { key: 'tags', label: 'Tags', icon: Tag },
  { key: 'delete', label: 'Delete', icon: Trash2, danger: true },
]

/**
 * Shared light Worq sub-navigation across a Space's Host workspaces (STORY-17, D-031, D-100).
 * Visually and structurally separates daily Live Operations (Occupancy, Check-in, Seat map)
 * from Space Settings (Edit details, Photos, Tags, Delete) with crisp group labels,
 * a hairline divider, a Framer Motion layoutId active underline, and 48px touch targets.
 */
export function SpaceSubNav({
  spaceId,
  current,
  spaceStatus,
}: {
  spaceId: string
  current: HostSpaceSection
  /** When non-verified, Occupancy and Check-in display "Locked until Verified" (H5). */
  spaceStatus?: SpaceStatus
}) {
  const shouldReduceMotion = useReducedMotion()
  const liveOpsLocked = Boolean(spaceStatus && spaceStatus !== 'verified')

  const renderLink = ({ key, label, srSuffix, icon: Icon, danger }: SectionItem) => {
    const isCurrent = key === current
    const isLocked = liveOpsLocked && (key === 'occupancy' || key === 'check-in')
    return (
      <Link
        key={key}
        href={`/host/spaces/${spaceId}/${key}`}
        aria-current={isCurrent ? 'page' : undefined}
        data-danger={danger ? 'true' : undefined}
        data-locked={isLocked ? 'true' : undefined}
        title={isLocked ? 'Locked until Verified' : undefined}
        className={cn(
          'wq-hs-subnav__link group relative inline-flex min-h-12 min-w-12 items-center gap-2 rounded-[8px] px-3 py-2 text-[14px] font-medium whitespace-normal transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]',
          danger && 'wq-hs-subnav__link--danger',
          isLocked && 'opacity-80',
        )}
      >
        {isLocked ? (
          <Lock className="size-3.5 shrink-0 text-[#7a5a1a]" aria-hidden="true" />
        ) : (
          <Icon
            className={cn(
              'size-4 shrink-0 transition-colors',
              danger
                ? 'text-[#7a1a12]'
                : isCurrent
                  ? 'text-[#215c3f]'
                  : 'text-[#3c4d41] group-hover:text-[#215c3f]',
            )}
            aria-hidden="true"
          />
        )}
        <span>
          {label}
          {srSuffix ? <span className="sr-only">{srSuffix}</span> : null}
        </span>
        {isLocked && (
          <span className="rounded-full border border-[#b79248]/45 bg-[#faf3de] px-2 py-0.5 text-[10px] font-semibold text-[#45360b]">
            Locked until Verified
          </span>
        )}
        {isCurrent && (
          <motion.span
            layoutId="host-space-subnav-indicator"
            aria-hidden="true"
            data-danger={danger ? 'true' : undefined}
            transition={shouldReduceMotion ? { duration: 0 } : HOST_INDICATOR_SPRING}
            className="wq-hs-subnav__bar"
          />
        )}
      </Link>
    )
  }

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup id="host-space-subnav">
        <nav aria-label="Space sections" className="wq-hs-subnav" data-ui="space-sub-nav">
          <div role="group" aria-label="Daily Operations" className="wq-hs-subnav__group">
            <span className="wq-hs-subnav__label">Daily Operations</span>
            <div className="wq-hs-subnav__items">{LIVE_OPS_SECTIONS.map(renderLink)}</div>
          </div>

          <span aria-hidden="true" className="wq-hs-subnav__divider" />

          <div
            role="group"
            aria-label="Space Settings"
            className="wq-hs-subnav__group wq-hs-subnav__group--settings"
          >
            <span className="wq-hs-subnav__label">Space Settings</span>
            <div className="wq-hs-subnav__items">{SETTINGS_SECTIONS.map(renderLink)}</div>
          </div>
        </nav>
      </LayoutGroup>
    </MotionConfig>
  )
}
