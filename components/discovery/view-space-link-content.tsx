'use client'

import { ArrowRight, Loader2 } from 'lucide-react'
import { useLinkStatus } from 'next/link'

/**
 * Inline pending indicator for the "View Space" `<Link>` on discovery cards.
 * Uses Next.js 16's `useLinkStatus()` so Seekers get immediate feedback on click
 * while the `/spaces/[spaceId]` route segment resolves.
 */
export function ViewSpaceLinkContent() {
  const { pending } = useLinkStatus()

  return (
    <>
      <span>{pending ? 'Opening…' : 'View Space'}</span>
      {pending ? (
        <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        <ArrowRight
          className="size-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      )}
      <span className="sr-only" aria-live="polite">
        {pending ? 'Opening space details…' : ''}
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
      className="ml-2 inline-block size-4 shrink-0 animate-spin align-middle text-primary"
      aria-label="Opening space…"
    />
  )
}
