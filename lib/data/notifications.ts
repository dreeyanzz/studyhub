import type { SupabaseClient } from '@supabase/supabase-js'

import type { PortalNotificationItem } from '@/components/notifications/notification-bell'
import type { Database } from '@/lib/supabase/database.types'

function formatShortTime(iso: string | null | undefined): string | undefined {
  if (!iso) return undefined
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return undefined
  const diffMs = Date.now() - date.getTime()
  const mins = Math.max(0, Math.floor(diffMs / 60000))
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export async function getSeekerNotifications(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<PortalNotificationItem[]> {
  try {
    const { data, error } = await supabase
      .from('reservations')
      .select('id, status, updated_at, spaces(name)')
      .eq('seeker_id', userId)
      .order('updated_at', { ascending: false })
      .limit(5)

    if (error || !data) return []

    return data.map((row) => {
      const spaceObj = Array.isArray(row.spaces) ? row.spaces[0] : row.spaces
      const spaceName = spaceObj?.name ?? 'your study space'
      const timeLabel = formatShortTime(row.updated_at)

      switch (row.status) {
        case 'pending_payment':
          return {
            id: `seeker-res-${row.id}-${row.status}`,
            title: `Payment pending at ${spaceName}`,
            description: 'Complete your sandbox payment before the hold window expires.',
            href: `/seeker/reservations/${row.id}`,
            tone: 'warning',
            timeLabel,
          }
        case 'reserved':
          return {
            id: `seeker-res-${row.id}-${row.status}`,
            title: `Seat held at ${spaceName}`,
            description:
              'Your QR check-in pass is ready. Arrive within your wait window.',
            href: `/seeker/reservations/${row.id}`,
            tone: 'success',
            timeLabel,
          }
        case 'occupied':
          return {
            id: `seeker-res-${row.id}-${row.status}`,
            title: `Checked in at ${spaceName}`,
            description: 'Your study session is active. You can check out early anytime.',
            href: `/seeker/reservations/${row.id}`,
            tone: 'info',
            timeLabel,
          }
        default:
          return {
            id: `seeker-res-${row.id}-${row.status}`,
            title: `Reservation ${row.status.replace('_', ' ')} — ${spaceName}`,
            description: 'Open My reservations to review your visit or leave a review.',
            href: '/seeker/reservations',
            tone: 'info',
            timeLabel,
          }
      }
    })
  } catch {
    return []
  }
}

export async function getHostNotifications(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<PortalNotificationItem[]> {
  try {
    const { data, error } = await supabase
      .from('spaces')
      .select('id, name, status, updated_at')
      .eq('host_id', userId)
      .order('updated_at', { ascending: false })
      .limit(6)

    if (error || !data) return []

    return data.map((space) => {
      const timeLabel = formatShortTime(space.updated_at)

      if (space.status === 'pending') {
        return {
          id: `host-space-${space.id}-${space.status}`,
          title: `${space.name} is awaiting verification`,
          description: 'An Administrator will review your space submission shortly.',
          href: '/host',
          tone: 'warning',
          timeLabel,
        }
      }
      if (space.status === 'rejected') {
        return {
          id: `host-space-${space.id}-${space.status}`,
          title: `${space.name} needs updates`,
          description: 'Verification was rejected. Edit your space details and resubmit.',
          href: `/host/spaces/${space.id}/edit`,
          tone: 'warning',
          timeLabel,
        }
      }
      if (space.status === 'taken_down') {
        return {
          id: `host-space-${space.id}-${space.status}`,
          title: `${space.name} was taken down`,
          description: 'Review your space status in the Host Portal.',
          href: '/host',
          tone: 'warning',
          timeLabel,
        }
      }
      return {
        id: `host-space-${space.id}-${space.status}`,
        title: `${space.name} is live on Worq`,
        description: 'Manage live seat occupancy or scan Seeker QR check-in passes.',
        href: `/host/spaces/${space.id}/occupancy`,
        tone: 'success',
        timeLabel,
      }
    })
  } catch {
    return []
  }
}

export async function getAdminNotifications(
  supabase: SupabaseClient<Database>,
): Promise<PortalNotificationItem[]> {
  try {
    const [{ data: pendingSpaces }, { count: flaggedCount }] = await Promise.all([
      supabase
        .from('spaces')
        .select('id, name, updated_at')
        .eq('status', 'pending')
        .order('updated_at', { ascending: false })
        .limit(4),
      supabase
        .from('review_reports')
        .select('*', { count: 'exact', head: true })
        .is('outcome', null),
    ])

    const items: PortalNotificationItem[] = []

    if ((flaggedCount ?? 0) > 0) {
      items.push({
        id: `admin-flagged-reviews-${flaggedCount}`,
        title: `${flaggedCount} flagged ${flaggedCount === 1 ? 'review' : 'reviews'} in queue`,
        description: 'Inspect reported Seeker reviews in the Moderation portal.',
        href: '/admin/moderation',
        tone: 'warning',
      })
    }

    for (const space of pendingSpaces ?? []) {
      items.push({
        id: `admin-pending-space-${space.id}`,
        title: `Pending verification: ${space.name}`,
        description: 'Review submitted details and photos to approve or reject.',
        href: '/admin/verification',
        tone: 'info',
        timeLabel: formatShortTime(space.updated_at),
      })
    }

    return items
  } catch {
    return []
  }
}
