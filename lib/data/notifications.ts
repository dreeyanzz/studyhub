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

type RecentReservation =
  Database['public']['Functions']['my_recent_reservations']['Returns'][number]

/**
 * One bell item per reservation (STORY-17, #485). Each status says where it leads:
 * a hold that is still open, or one that ended before check-in (expired, cancelled),
 * opens its own hold page, which explains what happened to the fee. A visit that
 * reached its wait window (completed, no_show) is paid, so it is in My reservations.
 */
export function seekerNotificationFor(
  row: Pick<RecentReservation, 'reservation_id' | 'reservation_status' | 'space_name'> & {
    updated_at: string | null
  },
): PortalNotificationItem {
  const spaceName = row.space_name || 'your study space'
  const base = {
    id: `seeker-res-${row.reservation_id}-${row.reservation_status}`,
    timeLabel: formatShortTime(row.updated_at),
  }
  const holdHref = `/seeker/reservations/${row.reservation_id}`

  switch (row.reservation_status) {
    case 'pending_payment':
      return {
        ...base,
        title: `Payment pending at ${spaceName}`,
        description: 'Complete your payment before the hold window expires.',
        href: holdHref,
        tone: 'warning',
      }
    case 'reserved':
      return {
        ...base,
        title: `Seat held at ${spaceName}`,
        description: 'Your QR check-in pass is ready. Arrive within your wait window.',
        href: holdHref,
        tone: 'success',
      }
    case 'occupied':
      return {
        ...base,
        title: `Checked in at ${spaceName}`,
        description: 'Your study session is active. You can check out early anytime.',
        href: holdHref,
        tone: 'info',
      }
    case 'expired':
      return {
        ...base,
        title: `Hold expired at ${spaceName}`,
        description: 'Open your hold to see how it ended and what happened to the fee.',
        href: holdHref,
        tone: 'info',
      }
    case 'cancelled':
      return {
        ...base,
        title: `Hold cancelled at ${spaceName}`,
        description: 'Open your hold to see how it ended and what happened to the fee.',
        href: holdHref,
        tone: 'info',
      }
    case 'no_show':
      return {
        ...base,
        title: `Missed check-in at ${spaceName}`,
        description:
          'Your wait window passed before check-in. Open My reservations to see the visit.',
        href: '/seeker/reservations',
        tone: 'info',
      }
    case 'completed':
      return {
        ...base,
        title: `Visit completed at ${spaceName}`,
        description: 'Open My reservations to review your visit or leave a review.',
        href: '/seeker/reservations',
        tone: 'info',
      }
  }
}

/**
 * The Seeker's bell: their 5 latest reservations, through my_recent_reservations.
 * Seekers have no grant on public.reservations (STORY-09 design §2), so a direct
 * table read always failed and the bell stayed empty (#485).
 */
export async function getSeekerNotifications(
  supabase: SupabaseClient<Database>,
): Promise<PortalNotificationItem[]> {
  try {
    const { data, error } = await supabase.rpc('my_recent_reservations', { p_limit: 5 })
    if (error || !data) return []
    return data.map(seekerNotificationFor)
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
          href: '/host/spaces',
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
          href: '/host/spaces',
          tone: 'warning',
          timeLabel,
        }
      }
      return {
        id: `host-space-${space.id}-${space.status}`,
        title: `${space.name} was approved`,
        description:
          'An Administrator approved this Space. It is now Verified and live on Worq.',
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
        href: `/admin/verification?tab=pending&inspect=${space.id}`,
        tone: 'info',
        timeLabel: formatShortTime(space.updated_at),
      })
    }

    return items
  } catch {
    return []
  }
}
