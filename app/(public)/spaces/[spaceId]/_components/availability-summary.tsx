import { FreshnessBadge } from '@/components/space/freshness-badge'

export interface AvailabilitySummaryProps {
  availableCount: number
  totalCount: number
  lastHostUpdatedAt: string | null
}

/**
 * Displays unit availability count alongside the Host-updated freshness timestamp
 * (STORY-11, FR-2.4, D-051). Never calls availability "live" or "real-time". (v2)
 */
export function AvailabilitySummary({
  availableCount,
  totalCount,
  lastHostUpdatedAt,
}: AvailabilitySummaryProps) {
  const countText =
    totalCount === 0
      ? 'No units listed yet'
      : `${availableCount} of ${totalCount} ${totalCount === 1 ? 'unit' : 'units'} available`

  return (
    <div className="wq-sp-avail-bar" aria-live="polite">
      <span
        className={`wq-sp-avail-count ${
          availableCount > 0 ? 'wq-sp-avail-count--open' : ''
        }`}
      >
        {countText}
      </span>
      <FreshnessBadge date={lastHostUpdatedAt} />
    </div>
  )
}
