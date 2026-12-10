'use client'

import type { ComponentType } from 'react'
import { useLinkStatus } from 'next/link'
import { Loader2 } from 'lucide-react'

import { cn } from '@/lib/utils'

interface NavLinkPendingIconProps {
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
  className?: string
}

/**
 * Renders a navigation link's icon and swaps it in-place for a spinning loader
 * the moment the parent `<Link>` enters a pending navigation state (`useLinkStatus()`).
 * Keeps the exact icon dimensions so there is zero layout shift.
 */
export function NavLinkPendingIcon({ icon: Icon, className }: NavLinkPendingIconProps) {
  const { pending } = useLinkStatus()

  if (pending) {
    return (
      <>
        <Loader2 aria-hidden="true" className={cn(className, 'animate-spin')} />
        <span className="sr-only">Loading…</span>
      </>
    )
  }

  return <Icon aria-hidden={true} className={className} />
}
