'use client'

// Minutes left in the payment window, counting down on the hold page, and a reload
// when the window passes, so the page shows the lapse (STORY-09 design §3, D-011).
// It speaks only at 5 minutes, at 1 minute and at the lapse (design §3, Accessibility).
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { formatCountdown, secondsRemaining } from '@/lib/check-in/countdown'
import { countdownAnnouncement, minutesLeft } from '@/lib/reservations/format'

/** At the lapse, ask the server again at most this often, in case the clocks differ. */
const LAPSE_REFRESH_MS = 5000

/** Standard 10-minute sandbox payment window (600 s) for the visual progress rail. */
const PAYMENT_WINDOW_SECONDS = 600

export function PaymentCountdown({
  deadline,
  variant = 'inline',
}: {
  deadline: string
  variant?: 'inline' | 'display'
}) {
  const router = useRouter()
  const [seconds, setSeconds] = useState(() => secondsRemaining(deadline))
  const [minutes, setMinutes] = useState(() => minutesLeft(deadline))
  const [announcement, setAnnouncement] = useState('')
  const lastMinutes = useRef(minutes)
  const lastRefresh = useRef(0)

  useEffect(() => {
    const timer = setInterval(() => {
      const nextSeconds = secondsRemaining(deadline)
      setSeconds(nextSeconds)
      const now = minutesLeft(deadline)
      if (now !== lastMinutes.current) {
        lastMinutes.current = now
        setMinutes(now)
        const said = countdownAnnouncement(now)
        if (said) setAnnouncement(said)
      }
      if (now <= 0 && Date.now() - lastRefresh.current >= LAPSE_REFRESH_MS) {
        // The page reads the hold through my_reservation, which records the lapse
        // first (D-047), so this reload shows how the hold ended.
        lastRefresh.current = Date.now()
        router.refresh()
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [deadline, router])

  if (variant === 'display') {
    const pct = Math.max(0, Math.min(100, (seconds / PAYMENT_WINDOW_SECONDS) * 100))
    return (
      <div className="wq-res-timer-block">
        <div className="wq-res-timer-readout" aria-hidden="true">
          <span className="wq-res-timer-digits" suppressHydrationWarning>
            {formatCountdown(seconds)}
          </span>
          <span className="wq-res-timer-sub" suppressHydrationWarning>
            {minutes === 1 ? '1 min left to pay' : `${minutes} min left to pay`}
          </span>
        </div>
        <div className="wq-res-timer-bar" aria-hidden="true">
          <div
            className="wq-res-timer-bar__fill"
            style={{ width: `${pct}%` }}
            suppressHydrationWarning
          />
        </div>
        <span className="sr-only" aria-live="polite">
          {announcement}
        </span>
      </div>
    )
  }

  return (
    <>
      {/* The server and the browser can round to different minutes at a boundary. */}
      <span aria-hidden="true" suppressHydrationWarning>
        ({minutes} min left)
      </span>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </>
  )
}
