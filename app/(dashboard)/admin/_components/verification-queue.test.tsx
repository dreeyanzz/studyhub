import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}))

vi.mock('@/app/(dashboard)/admin/verification/actions', () => ({
  setSpaceStatusAction: vi.fn(),
}))

vi.mock('./realtime-space-notice', () => ({
  RealtimeSpaceNotice: () => null,
}))

import {
  filterVerificationSpaces,
  VerificationQueue,
  type PendingSpace,
} from './verification-queue'

function sampleSpace(overrides: Partial<PendingSpace> = {}): PendingSpace {
  return {
    id: 'space-1',
    name: 'Kapihan Study Hall',
    description: 'Quiet study desks.',
    address: 'IT Park, Cebu City',
    opens_at: '08:00:00',
    closes_at: '22:00:00',
    status: 'pending',
    status_reason: null,
    status_changed_at: '2026-11-24T02:00:00Z',
    created_at: '2026-11-24T01:00:00Z',
    updated_at: '2026-11-24T02:00:00Z',
    host_name: 'Hugo Santos',
    photos: [],
    origin: null,
    events: [],
    ...overrides,
  }
}

describe('VerificationQueue search (#470)', () => {
  it('renders the search bar on all four tabs (Pending, Verified, Rejected, Taken down)', () => {
    for (const tab of ['pending', 'verified', 'rejected', 'taken_down'] as const) {
      const html = renderToStaticMarkup(
        <VerificationQueue tab={tab} initialSpaces={[sampleSpace({ status: tab })]} />,
      )
      expect(html).toContain('data-testid="verification-search-input"')
      expect(html).toContain('Search spaces by name, address, host, or month')
    }
  })

  it('filters spaces case-insensitively by Space name, address, and Host name', () => {
    const spaces: PendingSpace[] = [
      sampleSpace({
        id: '1',
        name: 'Kapihan Study Hall',
        address: 'IT Park, Cebu City',
        host_name: 'Hugo Santos',
      }),
      sampleSpace({
        id: '2',
        name: 'Lumina Co-Working',
        address: 'Banilad, Mandaue',
        host_name: 'Clara Lim',
      }),
      sampleSpace({
        id: '3',
        name: 'Harbor Quiet Room',
        address: 'Osmena Blvd, Cebu City',
        host_name: null,
      }),
    ]

    expect(filterVerificationSpaces(spaces, '').map((s) => s.id)).toEqual(['1', '2', '3'])
    expect(filterVerificationSpaces(spaces, 'LUMINA').map((s) => s.id)).toEqual(['2'])
    expect(filterVerificationSpaces(spaces, 'cebu city').map((s) => s.id)).toEqual([
      '1',
      '3',
    ])
    expect(filterVerificationSpaces(spaces, 'hugo').map((s) => s.id)).toEqual(['1'])
    expect(filterVerificationSpaces(spaces, 'no-such-space')).toEqual([])
  })
})
