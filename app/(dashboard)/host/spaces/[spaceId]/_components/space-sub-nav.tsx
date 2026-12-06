import Link from 'next/link'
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

import { cn } from '@/lib/utils'

export type HostSpaceSection =
  'occupancy' | 'check-in' | 'seat-map' | 'photos' | 'tags' | 'edit'

const SECTIONS: ReadonlyArray<{
  key: HostSpaceSection
  label: string
  icon: LucideIcon
}> = [
  { key: 'occupancy', label: 'Occupancy', icon: Users },
  { key: 'check-in', label: 'Check-in desk', icon: QrCode },
  { key: 'seat-map', label: 'Seat map', icon: LayoutGrid },
  { key: 'photos', label: 'Photos', icon: Camera },
  { key: 'tags', label: 'Tags', icon: Tag },
  { key: 'edit', label: 'Edit', icon: Pencil },
]

/**
 * Shared hairline tab strip across a Space's Host workspaces (STORY-17). Lets a Host
 * move directly between Occupancy, Check-in desk, Seat map, Photos, Tags, and Edit
 * without returning to /host.
 */
export function SpaceSubNav({
  spaceId,
  current,
}: {
  spaceId: string
  current: HostSpaceSection
}) {
  return (
    <nav
      aria-label="Space sections"
      className="-mb-px flex flex-wrap items-center gap-1 border-b border-foreground/11"
    >
      {SECTIONS.map(({ key, label, icon: Icon }) => {
        const isCurrent = key === current
        return (
          <Link
            key={key}
            href={`/host/spaces/${spaceId}/${key}`}
            aria-current={isCurrent ? 'page' : undefined}
            className={cn(
              'relative inline-flex h-auto min-h-12 max-w-full min-w-12 items-center gap-2 border-b-2 px-3.5 py-2.5 text-center text-sm font-medium whitespace-normal transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
              isCurrent
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:border-foreground/20 hover:text-foreground',
            )}
          >
            <Icon
              className={cn(
                'size-4 shrink-0',
                isCurrent ? 'text-primary' : 'text-muted-foreground',
              )}
              aria-hidden="true"
            />
            <span>{label}</span>
          </Link>
        )
      })}
      <Link
        href={`/host/spaces/${spaceId}/delete`}
        className="inline-flex h-auto min-h-12 min-w-12 items-center gap-1.5 border-b-2 border-transparent px-3.5 py-2.5 text-sm font-medium whitespace-nowrap text-destructive/85 transition-colors duration-150 hover:border-destructive/40 hover:text-destructive focus-visible:ring-2 focus-visible:ring-destructive focus-visible:outline-none sm:ml-auto"
      >
        <Trash2 className="size-4 shrink-0" aria-hidden="true" />
        <span>Delete</span>
      </Link>
    </nav>
  )
}
