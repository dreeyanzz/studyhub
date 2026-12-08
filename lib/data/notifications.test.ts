import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'

import type { Database } from '@/lib/supabase/database.types'

import {
  getHostNotifications,
  getSeekerNotifications,
  seekerNotificationFor,
} from './notifications'

const ID = 'ae000000-0000-4000-8000-000000000001'
const HOLD = `/seeker/reservations/${ID}`

function row(
  reservation_status: Database['public']['Enums']['reservation_status'],
  space_name = 'Kapihan Study Hall',
) {
  return { reservation_id: ID, reservation_status, space_name, updated_at: null }
}

describe('seekerNotificationFor (STORY-17, #485)', () => {
  it.each([
    ['pending_payment', HOLD, 'Payment pending at Kapihan Study Hall'],
    ['reserved', HOLD, 'Seat held at Kapihan Study Hall'],
    ['occupied', HOLD, 'Checked in at Kapihan Study Hall'],
    ['expired', HOLD, 'Hold expired at Kapihan Study Hall'],
    ['cancelled', HOLD, 'Hold cancelled at Kapihan Study Hall'],
    ['no_show', '/seeker/reservations', 'Missed check-in at Kapihan Study Hall'],
    ['completed', '/seeker/reservations', 'Visit completed at Kapihan Study Hall'],
  ] as const)('%s links to %s', (status, href, title) => {
    const item = seekerNotificationFor(row(status))
    expect(item.href).toBe(href)
    expect(item.title).toBe(title)
    expect(item.id).toBe(`seeker-res-${ID}-${status}`)
  })

  it('sends an ended hold to its own page, which explains the fee, not to the history', () => {
    for (const status of ['expired', 'cancelled'] as const) {
      const item = seekerNotificationFor(row(status))
      expect(item.description).toBe(
        'Open your hold to see how it ended and what happened to the fee.',
      )
      expect(item.description).not.toMatch(/review your visit/i)
    }
  })

  it('only asks for a review after a completed visit', () => {
    expect(seekerNotificationFor(row('completed')).description).toMatch(/review/)
    for (const status of [
      'pending_payment',
      'reserved',
      'occupied',
      'expired',
      'cancelled',
      'no_show',
    ] as const) {
      expect(seekerNotificationFor(row(status)).description).not.toMatch(/review/i)
    }
  })

  it('falls back to a generic name when the Space has none', () => {
    expect(seekerNotificationFor(row('cancelled', '')).title).toBe(
      'Hold cancelled at your study space',
    )
  })
})

describe('getSeekerNotifications', () => {
  it('reads through my_recent_reservations, never the reservations table', async () => {
    const rpc = vi.fn(async () => ({ data: [row('cancelled')], error: null }))
    const from = vi.fn()
    const supabase = { rpc, from } as unknown as SupabaseClient<Database>

    const items = await getSeekerNotifications(supabase)

    expect(rpc).toHaveBeenCalledWith('my_recent_reservations', { p_limit: 5 })
    expect(from).not.toHaveBeenCalled()
    expect(items).toHaveLength(1)
    expect(items[0]?.href).toBe(HOLD)
  })

  it('shows no items when the read fails', async () => {
    const rpc = vi.fn(async () => ({ data: null, error: { message: 'boom' } }))
    const supabase = { rpc } as unknown as SupabaseClient<Database>

    await expect(getSeekerNotifications(supabase)).resolves.toEqual([])
  })
})

describe('getHostNotifications (STORY-17)', () => {
  const SPACE = 'e0000000-0000-4000-8000-000000000009'

  function hostClient(status: Database['public']['Enums']['space_status']) {
    const rows = [{ id: SPACE, name: 'Kapihan Study Hall', status, updated_at: null }]
    const query = {
      select: () => query,
      eq: () => query,
      order: () => query,
      limit: async () => ({ data: rows, error: null }),
    }
    return { from: vi.fn(() => query) } as unknown as SupabaseClient<Database>
  }

  // /host is the analytics dashboard; a Space's status shows on /host/spaces.
  it.each([
    ['pending', '/host/spaces'],
    ['taken_down', '/host/spaces'],
    ['rejected', `/host/spaces/${SPACE}/edit`],
    ['verified', `/host/spaces/${SPACE}/occupancy`],
  ] as const)('a %s Space links to %s', async (status, href) => {
    const items = await getHostNotifications(hostClient(status), 'host-id')
    expect(items[0]?.href).toBe(href)
  })

  it('tells the Host when an Admin approved their Space and it is live on Worq', async () => {
    const items = await getHostNotifications(hostClient('verified'), 'host-id')
    expect(items[0]?.title).toBe('Kapihan Study Hall approved by Admin')
    expect(items[0]?.description).toContain('successfully been approved by the admin')
    expect(items[0]?.description).toContain('live on Worq')
  })
})
