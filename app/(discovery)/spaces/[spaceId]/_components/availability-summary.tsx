import Link from 'next/link'

import { FreshnessBadge } from '@/components/space/freshness-badge'
import type { SpaceAvailabilitySummary } from '@/lib/space/availability'

const DISCOVERY_HREF = '/spaces'

export interface AvailabilitySummaryProps {
  summary: SpaceAvailabilitySummary
}

/**
 * Zone availability above the seat map (STORY-11 design §3 Screen 1, TSK-11.5, D-051): each zone's
 * open count, a meter, and its oldest Available unit's "Host-updated · X min ago" (D-051). When no
 * unit is Available anywhere it says so (seeker-profile-no-available-unit).
 */
export function AvailabilitySummary({ summary }: AvailabilitySummaryProps) {
  return (
    <div className="sp-zones" aria-labelledby="availability-overview-heading">
      <h3 id="availability-overview-heading" className="sr-only">
        Current availability
      </h3>

      {summary.zones.length > 0 && (
        <ul className="sp-zones__list" aria-label="Zone availability breakdown">
          {summary.zones.map((zone) => {
            const hasAvailable = zone.availableUnits > 0
            const openRatio =
              zone.totalUnits > 0
                ? Math.round((zone.availableUnits / zone.totalUnits) * 100)
                : 0
            return (
              <li key={zone.zoneId} className="sp-zone" data-open={hasAvailable}>
                <span className="sp-zone__name">{zone.zoneName}</span>
                <span className="sp-zone__count">
                  <b>{zone.availableUnits} available</b>
                  <span className="muted"> of {zone.totalUnits}</span>
                </span>
                <span className="sp-zone__meter" aria-hidden="true">
                  <i style={{ width: `${openRatio}%` }} />
                </span>
                <span className="sp-zone__fresh">
                  {hasAvailable && zone.oldestAvailableHostUpdatedAt ? (
                    <FreshnessBadge date={zone.oldestAvailableHostUpdatedAt} />
                  ) : (
                    'No available units'
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      {summary.availableUnits === 0 && (
        <p
          data-testid="seeker-profile-no-available-unit"
          className="sp-note"
          role="status"
        >
          <b>No units available.</b> Check back later or{' '}
          <Link href={DISCOVERY_HREF} className="link sp-inline-link">
            explore other spaces
          </Link>
        </p>
      )}
    </div>
  )
}
