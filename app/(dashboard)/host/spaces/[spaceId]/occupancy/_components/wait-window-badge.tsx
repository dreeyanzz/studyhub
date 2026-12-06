'use client'

import { Clock } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { formatRelative, secondsRemaining } from '@/lib/check-in/countdown'
import { cn } from '@/lib/utils'

const LAPSE_REFRESH_MS = 5000

/**
 * Displays remaining check-in wait time for a Seeker-held reserved unit on the Host
 * occupancy screens (STORY-10 TSK-10.5, FR-3.3, STORY-17). Refreshes the route
 * automatically once the wait window hits zero so server-side lapse recording updates
 * the unit state.
 */
export function WaitWindowBadge({ waitWindowEndsAt }: { waitWindowEndsAt: string }) {
  const router = useRouter()
  const [remaining, setRemaining] = useState(() => secondsRemaining(waitWindowEndsAt))
  const lastRefresh = useRef(0)

  useEffect(() => {
    const tick = () => {
      const next = secondsRemaining(waitWindowEndsAt)
      setRemaining(next)

      if (next <= 0 && Date.now() - lastRefresh.current >= LAPSE_REFRESH_MS) {
        lastRefresh.current = Date.now()
        router.refresh()
      }
    }

    const syncId = window.setTimeout(tick, 0)
    const intervalId = window.setInterval(tick, 1000)

    return () => {
      window.clearTimeout(syncId)
      window.clearInterval(intervalId)
    }
  }, [router, waitWindowEndsAt])

  const expired = remaining <= 0

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 font-mono text-[13px] font-medium tabular-nums',
        expired
          ? 'border-[#b79248]/50 bg-[#faf3de] text-[#45360b]'
          : 'border-[#4a6d90]/45 bg-[#edf4f9] text-[#1b3753]',
      )}
      suppressHydrationWarning
    >
      <Clock
        className={cn('size-3.5 shrink-0', expired ? 'text-[#8c691c]' : 'text-[#2c5275]')}
        aria-hidden="true"
      />
      {expired ? 'Wait: expired' : `Wait: ${formatRelative(remaining)}`}
    </span>
  )
}
