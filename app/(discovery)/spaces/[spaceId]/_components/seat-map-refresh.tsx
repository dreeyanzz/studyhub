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
      <p className="sp-refresh__note">
        <span aria-hidden="true" className="sp-refresh__pulse" data-busy={isPending} />
        Checks the Host&apos;s map every 30 seconds
      </p>
      <button
        type="button"
        className="btn btn--secondary sp-refresh__btn"
        onClick={handleManualRefresh}
        aria-busy={isPending}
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
        <span>{isPending ? 'Refreshing…' : 'Refresh availability'}</span>
      </button>
      <span className="sr-only" aria-live="polite">
        {isPending ? 'Refreshing availability' : ''}
      </span>
    </div>
  )
}
