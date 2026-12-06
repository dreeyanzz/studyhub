'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Building2, Compass } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const NAV_TRANSITION_KEY = 'worq:nav-transition'

const linkClass = cn(
  buttonVariants({ variant: 'ghost' }),
  'h-auto min-h-12 min-w-12 max-w-full shrink rounded-lg px-3.5 py-2 text-sm font-medium whitespace-normal text-muted-foreground transition-colors duration-150 hover:bg-secondary/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
)

const currentLinkClass =
  'border border-foreground/12 bg-secondary text-foreground hover:bg-secondary hover:text-foreground'

function markToSpacesTransition() {
  try {
    sessionStorage.setItem(NAV_TRANSITION_KEY, 'host-to-spaces')
  } catch {
    // Ignore storage failures in restricted contexts.
  }
}

/**
 * Host portal primary navigation (STORY-05, STORY-17).
 * Marks "Spaces" as current page on /host and current section ("true") on nested Space routes.
 */
export function HostNav() {
  const pathname = usePathname() ?? ''
  const spacesCurrent =
    pathname === '/host' ? 'page' : pathname.startsWith('/host/') ? 'true' : undefined
  const discoveryCurrent =
    pathname === '/spaces' ? 'page' : pathname.startsWith('/spaces/') ? 'true' : undefined

  return (
    <nav aria-label="Host portal" className="flex flex-wrap items-center gap-1.5">
      <Link
        href="/host"
        aria-current={spacesCurrent}
        className={cn(linkClass, spacesCurrent && currentLinkClass)}
      >
        <Building2 aria-hidden="true" className="size-4 shrink-0" />
        Spaces
      </Link>
      <Link
        href="/spaces"
        aria-current={discoveryCurrent}
        onClick={markToSpacesTransition}
        className={cn(linkClass, discoveryCurrent && currentLinkClass)}
      >
        <Compass aria-hidden="true" className="size-4 shrink-0" />
        Discovery map
      </Link>
    </nav>
  )
}
