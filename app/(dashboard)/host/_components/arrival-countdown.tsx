'use client'

import { useEffect, useState } from 'react'

import { formatRelative, secondsRemaining } from '@/lib/check-in/countdown'

/**
 * "12 min left to check in" for one arriving Seeker on the Host Dashboard (TSK-17.8), ticking
 * every 15 seconds. The wait window's end comes from `unit_states()`; the page itself refreshes
 * every 30 seconds, which drops the line once the server ends the window.
 */
export function ArrivalCountdown({ endsAt }: { endsAt: string }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  const seconds = secondsRemaining(endsAt, now)
  return (
    <time dateTime={endsAt} suppressHydrationWarning>
      {seconds > 0 ? `${formatRelative(seconds)} to check in` : 'Wait window ended'}
    </time>
  )
}
