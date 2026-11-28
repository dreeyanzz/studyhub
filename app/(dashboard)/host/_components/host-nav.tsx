'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MotionConfig, motion } from 'framer-motion'
import { Building2, Compass } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const NAV_TRANSITION_KEY = 'worq:nav-transition'

const linkClass = cn(
  buttonVariants({ variant: 'ghost' }),
  'relative h-auto min-h-12 min-w-12 max-w-full shrink rounded-xl px-4 py-2 text-muted-foreground whitespace-normal transition-colors duration-200 hover:bg-surface-subtle hover:text-foreground active:scale-[0.98]',
)
const currentTextClass =
  'text-primary-foreground hover:bg-transparent hover:text-primary-foreground'

const PILL_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.85,
}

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
  const [slideFromRight, setSlideFromRight] = useState(false)
  const spacesCurrent =
    pathname === '/host' ? 'page' : pathname.startsWith('/host/') ? 'true' : undefined

  useEffect(() => {
    let frame = 0
    try {
      if (sessionStorage.getItem(NAV_TRANSITION_KEY) === 'spaces-to-host') {
        sessionStorage.removeItem(NAV_TRANSITION_KEY)
        frame = requestAnimationFrame(() => setSlideFromRight(true))
      }
    } catch {
      // Ignore storage failures.
    }
    return () => {
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <nav aria-label="Host portal" className="flex flex-wrap items-center gap-1.5">
        <Link
          href="/host"
          aria-current={spacesCurrent}
          className={cn(linkClass, spacesCurrent && currentTextClass)}
        >
          {spacesCurrent && (
            <motion.span
              layoutId="host-nav-highlight"
              aria-hidden="true"
              initial={slideFromRight ? { x: 110, opacity: 0.7 } : false}
              animate={{ x: 0, opacity: 1 }}
              transition={PILL_SPRING}
              className="absolute inset-0 rounded-xl bg-primary shadow-sm"
            />
          )}
          <Building2 aria-hidden="true" className="relative z-10 size-4 shrink-0" />
          <span className="relative z-10">Spaces</span>
        </Link>
        <Link href="/spaces" onClick={markToSpacesTransition} className={linkClass}>
          <Compass aria-hidden="true" className="relative z-10 size-4 shrink-0" />
          <span className="relative z-10">Discovery map</span>
        </Link>
      </nav>
    </MotionConfig>
  )
}
