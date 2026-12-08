import { describe, expect, it } from 'vitest'

import {
  buildAttentionItems,
  buildRecentReviews,
  formatAgo,
  RECENT_REVIEW_COMMENT_MAX,
  shortenComment,
  type AttentionSpaceInput,
  type AttentionUnitInput,
} from './attention'

// 10:00 in Manila (UTC+8).
const NOW = new Date('2026-12-08T02:00:00Z')
const minutesAgo = (m: number) => new Date(NOW.getTime() - m * 60_000).toISOString()
const minutesFromNow = (m: number) => new Date(NOW.getTime() + m * 60_000).toISOString()

function unit(overrides: Partial<AttentionUnitInput> = {}): AttentionUnitInput {
  return {
    unitId: 'u1',
    label: 'S1',
    seatState: 'available',
    hostUpdatedAt: minutesAgo(10),
    waitWindowEndsAt: null,
    ...overrides,
  }
}

function space(overrides: Partial<AttentionSpaceInput> = {}): AttentionSpaceInput {
  return {
    id: 'sp1',
    name: 'Kapihan Study Hall',
    status: 'verified',
    opensAt: '07:00',
    closesAt: '22:00',
    units: [unit()],
    ...overrides,
  }
}

describe('buildAttentionItems', () => {
  it('is empty when every Space is Verified, fresh and has no one on the way', () => {
    expect(buildAttentionItems([space()], NOW)).toEqual([])
  })

  it('lists a Reserved unit with a running wait window, linked to the check-in desk', () => {
    const items = buildAttentionItems(
      [
        space({
          units: [
            unit({
              unitId: 'u7',
              label: 'S7',
              seatState: 'reserved',
              waitWindowEndsAt: minutesFromNow(12),
            }),
          ],
        }),
      ],
      NOW,
    )
    expect(items).toEqual([
      {
        kind: 'arriving',
        key: 'arriving-u7',
        spaceId: 'sp1',
        spaceName: 'Kapihan Study Hall',
        unitLabel: 'S7',
        waitWindowEndsAt: minutesFromNow(12),
        href: '/host/spaces/sp1/check-in',
      },
    ])
  })

  it('skips a wait window that already ended, and holds still waiting for payment', () => {
    const items = buildAttentionItems(
      [
        space({
          units: [
            unit({ unitId: 'a', seatState: 'reserved', waitWindowEndsAt: minutesAgo(1) }),
            unit({ unitId: 'b', seatState: 'pending_payment' }),
          ],
        }),
      ],
      NOW,
    )
    expect(items).toEqual([])
  })

  it('flags a Verified Space that is open and untapped for over two hours', () => {
    const items = buildAttentionItems(
      [space({ units: [unit({ hostUpdatedAt: minutesAgo(180) })] })],
      NOW,
    )
    expect(items).toMatchObject([
      { kind: 'stale', spaceId: 'sp1', href: '/host/spaces/sp1/occupancy' },
    ])
  })

  it('uses the newest tap of the Space, and leaves it alone at exactly two hours', () => {
    expect(
      buildAttentionItems(
        [
          space({
            units: [
              unit({ unitId: 'a', hostUpdatedAt: minutesAgo(500) }),
              unit({ unitId: 'b', hostUpdatedAt: minutesAgo(120) }),
            ],
          }),
        ],
        NOW,
      ),
    ).toEqual([])
  })

  it('does not flag a closed Space, however old its last tap', () => {
    const items = buildAttentionItems(
      [
        space({
          opensAt: '18:00',
          closesAt: '23:00',
          units: [unit({ hostUpdatedAt: minutesAgo(900) })],
        }),
      ],
      NOW,
    )
    expect(items).toEqual([])
  })

  it('does not flag a Space with no units yet', () => {
    expect(buildAttentionItems([space({ units: [] })], NOW)).toEqual([])
  })

  it('names Spaces that are not approved, taken down or waiting, and ignores their units', () => {
    const items = buildAttentionItems(
      [
        space({ id: 'p', name: 'Pending One', status: 'pending' }),
        space({ id: 't', name: 'Taken One', status: 'taken_down' }),
        space({
          id: 'r',
          name: 'Rejected One',
          status: 'rejected',
          units: [unit({ seatState: 'reserved', waitWindowEndsAt: minutesFromNow(5) })],
        }),
      ],
      NOW,
    )
    expect(items.map((i) => [i.kind, i.href])).toEqual([
      ['rejected', '/host/spaces'],
      ['taken_down', '/host/spaces'],
      ['pending', '/host/spaces'],
    ])
  })

  it('orders arrivals, then Spaces to fix, then old seat maps, then Spaces waiting', () => {
    const items = buildAttentionItems(
      [
        space({ id: 'p', name: 'Pending', status: 'pending' }),
        space({
          id: 'old',
          name: 'Old map',
          units: [unit({ unitId: 'o', hostUpdatedAt: minutesAgo(300) })],
        }),
        space({
          id: 'older',
          name: 'Older map',
          units: [unit({ unitId: 'q', hostUpdatedAt: minutesAgo(600) })],
        }),
        space({ id: 'r', name: 'Rejected', status: 'rejected' }),
        space({
          id: 'v',
          name: 'Busy',
          units: [
            unit({
              unitId: 'late',
              seatState: 'reserved',
              waitWindowEndsAt: minutesFromNow(40),
            }),
            unit({
              unitId: 'soon',
              seatState: 'reserved',
              waitWindowEndsAt: minutesFromNow(3),
            }),
          ],
        }),
      ],
      NOW,
    )
    expect(items.map((i) => i.key)).toEqual([
      'arriving-soon',
      'arriving-late',
      'rejected-r',
      'stale-older',
      'stale-old',
      'pending-p',
    ])
  })
})

describe('buildRecentReviews', () => {
  const names = { sp1: 'Kapihan Study Hall', sp2: 'Sync Hub' }
  const row = (
    id: string,
    createdAt: string,
    spaceId = 'sp1',
    comment: string | null = 'ok',
  ) => ({
    id,
    spaceId,
    quietness: 5,
    wifiReliability: 4,
    cleanliness: 4,
    comfort: 4,
    comment,
    createdAt,
  })

  it('keeps the three newest, newest first, with the mean of the four scores', () => {
    const reviews = buildRecentReviews(
      [
        row('a', minutesAgo(400)),
        row('b', minutesAgo(5), 'sp2'),
        row('c', minutesAgo(60)),
        row('d', minutesAgo(30)),
      ],
      names,
    )
    expect(reviews.map((r) => r.id)).toEqual(['b', 'd', 'c'])
    expect(reviews[0]).toMatchObject({ spaceName: 'Sync Hub', rating: 4.3 })
  })

  it('turns a blank comment into none, and drops reviews of Spaces it was not given', () => {
    const reviews = buildRecentReviews(
      [row('a', minutesAgo(1), 'sp1', '   '), row('x', minutesAgo(2), 'elsewhere')],
      names,
    )
    expect(reviews).toEqual([expect.objectContaining({ id: 'a', comment: null })])
  })
  it('shortens comments in buildRecentReviews', () => {
    const long = 'word '.repeat(60).trim()
    const [review] = buildRecentReviews([row('a', minutesAgo(1), 'sp1', long)], names)
    expect(review!.comment!.length).toBeLessThanOrEqual(RECENT_REVIEW_COMMENT_MAX + 1)
    expect(review!.comment!.endsWith('…')).toBe(true)
  })
})

describe('shortenComment', () => {
  it('keeps a comment that fits', () => {
    expect(shortenComment('Quiet and bright.', 20)).toBe('Quiet and bright.')
    expect(shortenComment('x'.repeat(20), 20)).toBe('x'.repeat(20))
  })

  it('cuts a long comment at the last word break and adds an ellipsis', () => {
    expect(shortenComment('Quiet corner with steady Wi-Fi', 20)).toBe(
      'Quiet corner with…',
    )
  })

  it('cuts inside a word when there is no word break', () => {
    expect(shortenComment('x'.repeat(30), 20)).toBe(`${'x'.repeat(20)}…`)
  })
})

describe('formatAgo', () => {
  it.each([
    [0.5, 'Just now'],
    [12, '12 min ago'],
    [180, '3 hr ago'],
    [60 * 49, '2 d ago'],
  ])('%s minutes ago reads %s', (minutes, expected) => {
    expect(formatAgo(minutesAgo(minutes), NOW)).toBe(expected)
  })
})
