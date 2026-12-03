'use client'

import { Loader2 } from 'lucide-react'
import { useLinkStatus } from 'next/link'

/**
 * Inline pending indicator for the "Inspect seats" `<Link>` on discovery cards.
 * Uses Next.js 16's `useLinkStatus()` so Seekers get immediate feedback on click
 * while the `/spaces/[spaceId]` route segment resolves.
 */
export function ViewSpaceLinkContent() {
  const { pending } = useLinkStatus()

  return (
    <>
      <span>{pending ? 'Opening…' : 'Inspect seats'}</span>
      {pending ? (
        <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
          <path className="m-arrow__stem" d="M1 6h8" />
          <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
        </svg>
      )}
      <span className="sr-only" aria-live="polite">
        {pending ? 'Opening seat map…' : ''}
      </span>
    </>
  )
}

/**
 * Subtle inline spinner beside a Space's heading link while navigation is pending.
 */
export function ViewSpaceTitlePendingIndicator() {
  const { pending } = useLinkStatus()
  if (!pending) return null

  return (
    <Loader2
      className="ml-2 inline-block size-4 shrink-0 animate-spin align-middle text-[#215c3f]"
      aria-label="Opening space…"
    />
  )
}
