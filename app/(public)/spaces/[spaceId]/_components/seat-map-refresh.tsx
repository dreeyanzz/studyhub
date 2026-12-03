'use client'

import { RefreshCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

/**
 * Refreshes the Space profile Server Component so Seekers can pull the latest
 * Host-updated seat map without reloading the whole page (STORY-11, D-051).
 */
export function SeatMapRefresh() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function handleRefresh() {
    startTransition(() => {
      router.refresh()
    })
  }

  return (
    <button
      type="button"
      onClick={handleRefresh}
      disabled={isPending}
      className="btn btn--ghost"
      aria-label="Refresh seat availability"
    >
      <RefreshCw
        className={`size-4 ${isPending ? 'animate-spin' : ''}`}
        aria-hidden="true"
      />
      <span>{isPending ? 'Refreshing...' : 'Refresh'}</span>
    </button>
  )
}
