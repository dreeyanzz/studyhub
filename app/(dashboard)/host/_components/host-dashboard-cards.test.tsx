import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { AttentionItem, RecentReview } from '@/lib/host-dashboard/attention'

import { HostAttentionCard } from './host-attention-card'
import { HostRecentReviewsCard } from './host-recent-reviews-card'

const NOW = new Date('2026-12-08T02:00:00Z')
const minutesAgo = (m: number) => new Date(NOW.getTime() - m * 60_000).toISOString()

function pending(i: number): AttentionItem {
  return {
    kind: 'pending',
    key: `pending-${i}`,
    spaceId: `sp${i}`,
    spaceName: `Space ${i}`,
    href: '/host/spaces',
  }
}

describe('HostAttentionCard (TSK-17.8)', () => {
  it('says the Host is all caught up when there is nothing to do', () => {
    const html = renderToStaticMarkup(<HostAttentionCard items={[]} loaded now={NOW} />)
    expect(html).toMatch(/<h2 id="host-attention-heading"[^>]*>What needs you<\/h2>/)
    expect(html).toContain('You&#x27;re all caught up')
    expect(html).not.toContain('<ul')
  })

  it('does not claim all caught up when the reads failed', () => {
    const html = renderToStaticMarkup(
      <HostAttentionCard items={[]} loaded={false} now={NOW} />,
    )
    expect(html).toContain('We could not load this list')
    expect(html).not.toContain('all caught up')
  })

  it('makes each line one link named by its sentence', () => {
    const html = renderToStaticMarkup(
      <HostAttentionCard
        now={NOW}
        loaded
        items={[
          {
            kind: 'stale',
            key: 'stale-sp1',
            spaceId: 'sp1',
            spaceName: 'Kapihan Study Hall',
            hostUpdatedAt: minutesAgo(180),
            href: '/host/spaces/sp1/occupancy',
          },
        ]}
      />,
    )
    expect(html).toMatch(
      /<a[^>]*href="\/host\/spaces\/sp1\/occupancy"[^>]*>.*Kapihan Study Hall&#x27;s seat map may be out of date.*You last updated it 3 hr ago.*<\/a>/,
    )
  })

  it('shows an arriving Seeker with the unit, the Space and the wait window left', () => {
    const html = renderToStaticMarkup(
      <HostAttentionCard
        now={NOW}
        loaded
        items={[
          {
            kind: 'arriving',
            key: 'arriving-u7',
            spaceId: 'sp1',
            spaceName: 'Kapihan Study Hall',
            unitLabel: 'S7',
            waitWindowEndsAt: new Date(Date.now() + 12 * 60_000).toISOString(),
            href: '/host/spaces/sp1/check-in',
          },
        ]}
      />,
    )
    expect(html).toContain('href="/host/spaces/sp1/check-in"')
    expect(html).toContain('S7 at Kapihan Study Hall')
    expect(html).toMatch(/1[12] min left to check in/)
  })

  it('shows five lines and links the rest to Your Spaces', () => {
    const items = Array.from({ length: 8 }, (_, i) => pending(i))
    const html = renderToStaticMarkup(
      <HostAttentionCard items={items} loaded now={NOW} />,
    )
    expect(html.match(/<li>/g)).toHaveLength(5)
    expect(html).toMatch(
      /<a[^>]*href="\/host\/spaces"[^>]*>and 3 more in Your Spaces<\/a>/,
    )
  })
})

describe('HostRecentReviewsCard (TSK-17.8)', () => {
  const review = (overrides: Partial<RecentReview> = {}): RecentReview => ({
    id: 'r1',
    spaceId: 'sp1',
    spaceName: 'Sync Hub',
    rating: 4.3,
    comment: 'Quiet in the morning, outlets at every seat.',
    createdAt: minutesAgo(60 * 50),
    ...overrides,
  })

  it('says there are no reviews yet', () => {
    const html = renderToStaticMarkup(
      <HostRecentReviewsCard reviews={[]} loaded now={NOW} />,
    )
    expect(html).toMatch(/<h2 id="host-reviews-heading"[^>]*>Recent reviews<\/h2>/)
    expect(html).toContain('No reviews yet')
  })

  it('shows the score to screen readers out of 5, the Space link, the age and the comment', () => {
    const html = renderToStaticMarkup(
      <HostRecentReviewsCard reviews={[review()]} loaded now={NOW} />,
    )
    expect(html).toContain('4.3<span class="sr-only"> out of 5</span>')
    expect(html).toMatch(/<a[^>]*href="\/spaces\/sp1"[^>]*>Sync Hub<\/a>/)
    expect(html).toContain('2 d ago')
    expect(html).toContain('Quiet in the morning, outlets at every seat.')
  })

  it('says when a review has no comment', () => {
    const html = renderToStaticMarkup(
      <HostRecentReviewsCard reviews={[review({ comment: null })]} loaded now={NOW} />,
    )
    expect(html).toContain('No comment, just a rating.')
  })
})
