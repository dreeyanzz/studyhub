'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useTransition } from 'react'

/** Poll interval while the tab is visible so open seats stay current (STORY-17). */
export const AUTO_REFRESH_MS = 30_000
/** Minimum gap between focus/visibility refreshes so paired events don't double-fire. */
const MIN_FOCUS_REFRESH_GAP_MS = 5_000

/**
 * Keeps the Space profile's seat map and availability current without a DB change:
 * refreshes the Server Component on tab focus, every 30s while visible, and on tap.
 */
export function SeatMapRefresh() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const lastRefreshRef = useRef(0)

  useEffect(() => {
    const triggerRefresh = (respectGap: boolean) => {
      if (document.visibilityState !== 'visible') return
      const now = Date.now()
      if (respectGap && now - lastRefreshRef.current < MIN_FOCUS_REFRESH_GAP_MS) {
        return
      }
      lastRefreshRef.current = now
      startTransition(() => {
        router.refresh()
      })
    }

    const onFocusOrVisible = () => triggerRefresh(true)
    window.addEventListener('focus', onFocusOrVisible)
    document.addEventListener('visibilitychange', onFocusOrVisible)

    const timer = setInterval(() => triggerRefresh(true), AUTO_REFRESH_MS)

    return () => {
      window.removeEventListener('focus', onFocusOrVisible)
      document.removeEventListener('visibilitychange', onFocusOrVisible)
      clearInterval(timer)
    }
  }, [router])

  function handleManualRefresh() {
    lastRefreshRef.current = Date.now()
    startTransition(() => {
      router.refresh()
    })
  }

  return (
    <div className="sp-refresh">
      {/* Icon only: the map refreshes itself every 30 seconds, so this is the quiet fallback. */}
      <button
        type="button"
        className="sp-refresh__btn"
        onClick={handleManualRefresh}
        aria-busy={isPending}
        aria-label="Refresh availability"
        title="Refresh availability (updates every 30 seconds)"
      >
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          className="sp-refresh__icon"
          data-spin={isPending}
        >
          <path
            d="M13.5 8a5.5 5.5 0 1 1-1.61-3.89M13.5 2.5v3h-3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <span className="sr-only" aria-live="polite">
        {isPending ? 'Refreshing availability' : ''}
      </span>
    </div>
  )
}
