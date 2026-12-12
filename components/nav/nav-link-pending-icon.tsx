'use client'

import type { ComponentType, ReactNode } from 'react'
import { useLinkStatus } from 'next/link'
import { Loader2 } from 'lucide-react'

import { cn } from '@/lib/utils'

interface NavLinkPendingIconProps {
  icon?: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
  children?: ReactNode
  className?: string
}

/**
 * Renders a navigation link's icon and swaps it in-place for a spinning loader
 * the moment the parent `<Link>` enters a pending navigation state (`useLinkStatus()`).
 * Keeps the exact icon dimensions so there is zero layout shift.
 *
 * Client Components can pass `icon={Icon}`; Server Components should pass the
 * rendered icon as `children` so it serializes across the RSC boundary.
 */
export function NavLinkPendingIcon({
  icon: Icon,
  children,
  className,
}: NavLinkPendingIconProps) {
  const { pending } = useLinkStatus()

  if (pending) {
    return (
      <>
        <Loader2 aria-hidden="true" className={cn(className, 'animate-spin')} />
        <span className="sr-only">Loading…</span>
      </>
    )
  }

  if (Icon) {
    return <Icon aria-hidden={true} className={className} />
  }

  return <>{children}</>
}
