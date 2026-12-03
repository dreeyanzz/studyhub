import Link from 'next/link'

import type { SpaceAvailabilitySummary } from '@/lib/space/availability'

const DISCOVERY_HREF = '/spaces'

export interface AvailabilitySummaryProps {
  summary: SpaceAvailabilitySummary
}

/**
 * Shown above the seat map only when no unit is Available anywhere in the Space
 * (seeker-profile-no-available-unit, STORY-11 design §3 Screen 1). The per-zone counts live on the
 * map itself (each zone's plan) and each unit's Host-updated time in its tile and ticket (D-051).
 */
export function AvailabilitySummary({ summary }: AvailabilitySummaryProps) {
  if (summary.availableUnits > 0) return null
  return (
    <p data-testid="seeker-profile-no-available-unit" className="sp-note" role="status">
      <b>No units available.</b> Check back later or{' '}
      <Link href={DISCOVERY_HREF} className="link sp-inline-link">
        explore other spaces
      </Link>
    </p>
  )
}
