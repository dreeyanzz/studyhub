import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { SpaceEventItem } from '@/lib/data/verification'
import { describeSpaceEvent, SpaceEventsList } from './space-events-list'
import {
  formatQueueDuration,
  VerificationCard,
  type VerificationCardItem,
} from './verification-card'

const space: VerificationCardItem = {
  id: 'e0000000-0000-4000-8000-000000000001',
  name: 'Kapihan Study Hub',
  description: 'Quiet space',
  address: '123 Cebu Tech Park, Cebu City',
  opens_at: '08:00:00',
  closes_at: '22:00:00',
  status: 'pending',
  status_reason: null,
  status_changed_at: '2026-11-20T08:00:00Z',
  created_at: '2026-11-01T08:00:00Z',
  updated_at: '2026-11-01T08:00:00Z',
  host_name: 'Hugo Santos',
  origin: null,
  events: [],
}

const render = (item: VerificationCardItem, options: { stale?: boolean } = {}) =>
  renderToStaticMarkup(
    <VerificationCard space={item} onInspect={() => {}} stale={options.stale} />,
  )

/** The visible labels of the card's buttons, without the sr-only Space name. */
const buttons = (html: string) =>
  [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map((m) =>
    (m[1] ?? '')
      .replace(/<span class="sr-only">[^<]*<\/span>/g, '')
      .replace(/<[^>]+>/g, '')
      .trim(),
  )

describe('VerificationCard (minimal card + Inspect drawer trigger)', () => {
  it('renders only essential identity (Space name, address, Host, status) and omits daily hours, waiting since, and Approve/Reject', () => {
    const html = render(space)

    expect(html).toContain('Kapihan Study Hub')
    expect(html).toContain('123 Cebu Tech Park, Cebu City')
    expect(html).toContain('Host: Hugo Santos')
    expect(html).toContain('Pending verification')
    expect(html).toContain('Inspect')
    expect(html).toContain('<span class="sr-only"> Kapihan Study Hub</span>')

    expect(html).not.toContain('Daily hours')
    expect(html).not.toContain('Waiting since')
    expect(html).not.toContain('Quiet space')
    expect(html).not.toContain('Approve')
    expect(html).not.toContain('Reject')
  })

  it('falls back to "Unnamed" when the Host has no name', () => {
    for (const host_name of [null, '', '   ']) {
      const html = render({ ...space, host_name })

      expect(html).toContain('Host: Unnamed')
    }
  })

  it.each([
    ['pending', 'Pending verification'],
    ['verified', 'Verified'],
    ['rejected', 'Rejected'],
    ['taken_down', 'Taken down'],
  ] as const)(
    'a %s Space shows its status badge and single Inspect button',
    (status, badge) => {
      const html = render({ ...space, status })

      expect(buttons(html)).toEqual(['Inspect'])
      expect(html).toContain(`>${badge}</span>`)
    },
  )

  it('marks an Edited or Resubmitted Pending Space', () => {
    expect(render({ ...space, origin: 'edited' })).toContain('>Edited</span>')
    expect(render({ ...space, origin: 'resubmitted' })).toContain('>Resubmitted</span>')
  })

  it('shows waiting and verified durations in minutes/hours', () => {
    const base = Date.parse('2026-12-08T08:00:00Z')
    expect(formatQueueDuration('2026-12-08T08:00:00Z', 'pending', base)).toBe(
      'Posted just now',
    )
    expect(formatQueueDuration('2026-12-08T07:45:00Z', 'pending', base)).toBe(
      'Waiting 15 mins',
    )
    expect(formatQueueDuration('2026-12-08T06:00:00Z', 'verified', base)).toBe(
      'Verified 2h ago',
    )
  })

  it('shows Updated by Host notice and enabled Reload button when stale (D-086)', () => {
    const html = render(space, { stale: true })

    expect(html).toContain('Updated by Host')
    expect(html).toContain('Kapihan Study Hub was just changed.')
    expect(html).toMatch(/role="status"/)
    for (const button of html.match(/<button[^>]*>/g) ?? []) {
      if (!/Reload latest version/.test(button)) continue
      expect(button).not.toContain('disabled')
    }
  })
})

function event(overrides: Partial<SpaceEventItem>): SpaceEventItem {
  return {
    id: 'a1',
    fromStatus: null,
    toStatus: null,
    reason: null,
    oldName: null,
    newName: null,
    oldAddress: null,
    newAddress: null,
    oldLatitude: null,
    newLatitude: null,
    oldLongitude: null,
    newLongitude: null,
    actorName: 'Ana Admin',
    actorDeleted: false,
    createdAt: '2026-11-20T08:00:00Z',
    sinceLastVerified: false,
    ...overrides,
  }
}

describe('SpaceEventsList (D-086)', () => {
  it('says when nothing has changed yet', () => {
    expect(renderToStaticMarkup(<SpaceEventsList events={[]} />)).toContain(
      'No changes recorded yet.',
    )
  })

  it('writes status moves and identity changes as old → new', () => {
    expect(
      describeSpaceEvent(
        event({ fromStatus: 'verified', toStatus: 'taken_down', reason: 'Closed' }),
      ),
    ).toEqual(['Verified → Taken down', 'Reason: Closed'])
    expect(
      describeSpaceEvent(
        event({
          oldName: 'Old',
          newName: 'New',
          oldAddress: '1 A St',
          newAddress: '2 B St',
          newLatitude: 10.3,
          newLongitude: 123.9,
        }),
      ),
    ).toEqual([
      'Name: Old → New',
      'Address: 1 A St → 2 B St',
      'Map pin: None → 10.3, 123.9',
    ])
  })

  it('marks "Latest" and "Since last verified" in words, and deleted actors', () => {
    const html = renderToStaticMarkup(
      <SpaceEventsList
        events={[
          event({
            id: 'a2',
            sinceLastVerified: true,
            actorDeleted: true,
            actorName: null,
          }),
          event({ id: 'a1' }),
        ]}
      />,
    )
    expect(html.match(/>Latest</g)).toHaveLength(1)
    expect(html.match(/>Since last verified</g)).toHaveLength(1)
    expect(html).toContain('Deleted account')
    expect(html).toContain('aria-label="List of changes"')
  })
})
