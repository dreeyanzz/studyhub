'use client'

import Link from 'next/link'
import { MotionConfig, motion, useReducedMotion } from 'framer-motion'
import {
  Camera,
  LayoutGrid,
  Pencil,
  QrCode,
  Tag,
  Trash2,
  Users,
  type LucideIcon,
} from 'lucide-react'

import { HOST_INDICATOR_SPRING } from '@/app/(dashboard)/host/_components/host-motion'
import { cn } from '@/lib/utils'

export type HostSpaceSection =
  'occupancy' | 'check-in' | 'seat-map' | 'photos' | 'tags' | 'edit' | 'delete'

const SECTIONS: ReadonlyArray<{
  key: HostSpaceSection
  label: string
  icon: LucideIcon
  danger?: boolean
}> = [
  { key: 'occupancy', label: 'Occupancy', icon: Users },
  { key: 'check-in', label: 'Check-in desk', icon: QrCode },
  { key: 'seat-map', label: 'Seat map', icon: LayoutGrid },
  { key: 'photos', label: 'Photos', icon: Camera },
  { key: 'tags', label: 'Tags', icon: Tag },
  { key: 'edit', label: 'Edit', icon: Pencil },
  { key: 'delete', label: 'Delete', icon: Trash2, danger: true },
]

/**
 * Shared light Worq sub-navigation across a Space's Host workspaces (STORY-17, D-031, D-100).
 * Uses a Framer Motion layoutId active underline and 48px touch targets so every
 * /host/spaces/[spaceId]/* route shares one crisp operational tab bar.
 */
export function SpaceSubNav({
  spaceId,
  current,
}: {
  spaceId: string
  current: HostSpaceSection
}) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <MotionConfig reducedMotion="user">
      <nav
        aria-label="Space sections"
        className="wq-hs-subnav flex flex-wrap items-center gap-1 border-b border-[#173c2d]/13 pb-0.5"
      >
        {SECTIONS.map(({ key, label, icon: Icon, danger }) => {
          const isCurrent = key === current
          return (
            <Link
              key={key}
              href={`/host/spaces/${spaceId}/${key}`}
              aria-current={isCurrent ? 'page' : undefined}
              data-danger={danger ? 'true' : undefined}
              className={cn(
                'wq-hs-subnav__link group relative inline-flex min-h-12 min-w-12 items-center gap-2 rounded-[8px] px-3.5 py-2 text-[15px] font-medium whitespace-normal transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]',
                danger && 'sm:ml-auto',
              )}
            >
              <Icon
                className={cn(
                  'size-4 shrink-0 transition-colors',
                  danger
                    ? 'text-[#7a1a12]'
                    : isCurrent
                      ? 'text-[#215c3f]'
                      : 'text-[#536356] group-hover:text-[#215c3f]',
                )}
                aria-hidden="true"
              />
              <span>{label}</span>
              {isCurrent && (
                <motion.span
                  layoutId="host-space-subnav-indicator"
                  aria-hidden="true"
                  data-danger={danger ? 'true' : undefined}
                  transition={
                    shouldReduceMotion ? { duration: 0 } : HOST_INDICATOR_SPRING
                  }
                  className="wq-hs-subnav__bar"
                />
              )}
            </Link>
          )
        })}
      </nav>
    </MotionConfig>
  )
}
