'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Building2, Compass } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const NAV_TRANSITION_KEY = 'worq:nav-transition'

const linkClass = cn(
  buttonVariants({ variant: 'ghost' }),
  'h-auto min-h-12 min-w-12 max-w-full shrink rounded-xl px-4 py-2 text-muted-foreground whitespace-normal transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none hover:bg-surface-subtle hover:text-foreground active:scale-[0.98]',
)
const currentClass =
  'bg-primary text-primary-foreground shadow-sm hover:bg-primary-hover hover:text-primary-foreground'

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
  const pathname = usePathname()
  const [animateExpand, setAnimateExpand] = useState(false)
  const spacesCurrent =
    pathname === '/host' ? 'page' : pathname.startsWith('/host/') ? 'true' : undefined

  useEffect(() => {
    let frame = 0
    try {
      if (sessionStorage.getItem(NAV_TRANSITION_KEY) === 'spaces-to-host') {
        sessionStorage.removeItem(NAV_TRANSITION_KEY)
        frame = requestAnimationFrame(() => setAnimateExpand(true))
      }
    } catch {
      // Ignore storage failures.
    }
    return () => {
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <nav aria-label="Host portal" className="flex flex-wrap items-center gap-1.5">
      <Link
        href="/host"
        aria-current={spacesCurrent}
        className={cn(linkClass, spacesCurrent && currentClass)}
      >
        <Building2 aria-hidden="true" className="size-4 shrink-0" />
        <span
          className={
            animateExpand
              ? 'inline-block overflow-hidden whitespace-nowrap motion-safe:animate-[worq-nav-label-expand_320ms_cubic-bezier(0.22,1,0.36,1)_both]'
              : undefined
          }
        >
          Spaces
        </span>
      </Link>
      <Link href="/spaces" onClick={markToSpacesTransition} className={linkClass}>
        <Compass aria-hidden="true" className="size-4 shrink-0" />
        <span>Discovery map</span>
      </Link>
    </nav>
  )
}
