'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { Building2, Compass, LayoutDashboard } from 'lucide-react'

import { NavLinkPendingIcon } from '@/components/nav/nav-link-pending-icon'
import { cn } from '@/lib/utils'

import { HOST_DRAWER_SPRING, HOST_INDICATOR_SPRING } from './host-motion'

const NAV_TRANSITION_KEY = 'worq:nav-transition'

function markToSpacesTransition() {
  try {
    sessionStorage.setItem(NAV_TRANSITION_KEY, 'host-to-spaces')
  } catch {
    // Ignore storage failures in restricted contexts.
  }
}

function getDashboardCurrent(pathname: string): 'page' | undefined {
  if (pathname === '/host') return 'page'
  return undefined
}

function getSpacesCurrent(pathname: string): 'page' | 'true' | undefined {
  if (pathname === '/host/spaces') return 'page'
  if (pathname.startsWith('/host/spaces/')) return 'true'
  return undefined
}

function getDiscoveryCurrent(pathname: string): 'page' | 'true' | undefined {
  if (pathname === '/spaces') return 'page'
  if (pathname.startsWith('/spaces/')) return 'true'
  return undefined
}

const HOST_NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    href: '/host',
    icon: LayoutDashboard,
    getCurrent: getDashboardCurrent,
    onNavigate: undefined,
  },
  {
    id: 'spaces',
    label: 'Your Spaces',
    href: '/host/spaces',
    icon: Building2,
    getCurrent: getSpacesCurrent,
    onNavigate: undefined,
  },
  {
    id: 'discovery',
    label: 'Discovery map',
    href: '/spaces',
    icon: Compass,
    getCurrent: getDiscoveryCurrent,
    onNavigate: markToSpacesTransition,
  },
] as const

/**
 * Host portal primary navigation (STORY-05, STORY-17, D-031, D-100).
 * Matches SeekerTopBar's desktop nav geometry and 2px Framer Motion layoutId
 * emerald underline on the light Worq top bar.
 */
export function HostNav() {
  const pathname = usePathname() || '/host'
  const shouldReduceMotion = useReducedMotion()

  return (
    <MotionConfig reducedMotion="user">
      {/* wq-seeker-links and wq-seeker-link only apply on public pages, where the kit's nav styles
          would otherwise stack each icon over its label (HostTopBar, STORY-17). */}
      <nav
        aria-label="Host portal"
        className="wq-seeker-links hidden min-w-0 flex-1 items-center gap-1 lg:flex"
      >
        {HOST_NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const current = item.getCurrent(pathname)
          const active = Boolean(current)

          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={current}
              onClick={item.onNavigate}
              className={cn(
                'wq-seeker-link group relative inline-flex min-h-12 min-w-12 items-center gap-2 rounded-[8px] px-3 py-2 text-[15px] font-medium whitespace-nowrap text-[#173c2d] transition-colors duration-150 hover:text-[#215c3f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]',
                active && 'font-semibold text-[#173c2d]',
              )}
            >
              <NavLinkPendingIcon
                icon={Icon}
                className={cn(
                  'size-4 shrink-0 transition-colors',
                  active ? 'text-[#215c3f]' : 'text-[#536356] group-hover:text-[#215c3f]',
                )}
              />
              <span>{item.label}</span>
              {active && (
                <motion.span
                  layoutId="host-nav-highlight"
                  aria-hidden="true"
                  transition={
                    shouldReduceMotion ? { duration: 0 } : HOST_INDICATOR_SPRING
                  }
                  className="pointer-events-none absolute inset-x-3 bottom-1.5 h-[2px] rounded-full bg-[#215c3f]"
                />
              )}
            </Link>
          )
        })}
      </nav>
    </MotionConfig>
  )
}

/**
 * Responsive mobile/tablet drawer button & slide-down navigation panel for HostHeader,
 * matching SeekerTopBar's exact 48x48 toggle and AnimatePresence drawer.
 */
export function HostMobileMenu() {
  const pathname = usePathname() || '/host'
  const shouldReduceMotion = useReducedMotion()
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null)
  const menuOpen = menuOpenPath === pathname
  const toggleRef = useRef<HTMLButtonElement>(null)
  const drawerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    requestAnimationFrame(() => {
      drawerRef.current?.querySelector<HTMLElement>('a[href], button')?.focus()
    })

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpenPath(null)
        toggleRef.current?.focus()
        return
      }
      if (event.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (!first || !last) return
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    const mq = window.matchMedia('(min-width: 1024px)')
    const handleMedia = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpenPath(null)
    }

    document.addEventListener('keydown', handleKeyDown)
    mq.addEventListener('change', handleMedia)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', handleKeyDown)
      mq.removeEventListener('change', handleMedia)
    }
  }, [menuOpen])

  return (
    <MotionConfig reducedMotion="user">
      <button
        ref={toggleRef}
        type="button"
        className="inline-grid size-[48px] shrink-0 place-items-center rounded-[10px] border border-[#173c2d]/20 bg-[#ffffff] text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#e5eddc]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f] lg:hidden"
        aria-expanded={menuOpen}
        aria-controls="wq-host-drawer"
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        onClick={() => setMenuOpenPath((prev) => (prev === pathname ? null : pathname))}
      >
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          {menuOpen ? (
            <path
              d="M4 4l10 10M14 4L4 14"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M2 5h14M2 13h14"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          )}
        </svg>
      </button>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              key="host-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
              onClick={() => setMenuOpenPath(null)}
              aria-hidden="true"
              className="fixed inset-x-0 top-[72px] bottom-0 z-40 bg-[#173c2d]/25 lg:hidden"
            />
            <motion.div
              ref={drawerRef}
              key="host-drawer-panel"
              id="wq-host-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Host mobile navigation"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={shouldReduceMotion ? { duration: 0 } : HOST_DRAWER_SPRING}
              className="fixed inset-x-0 top-[72px] z-50 max-h-[calc(100svh-72px)] overflow-y-auto border-b border-[#173c2d]/12 bg-[#f8f9f3] px-3 py-4 text-[#173c2d] shadow-lg sm:px-8 lg:hidden"
            >
              <nav aria-label="Host mobile navigation">
                <ul className="divide-y divide-[#173c2d]/10">
                  {HOST_NAV_ITEMS.map((item) => {
                    const Icon = item.icon
                    const current = item.getCurrent(pathname)
                    const active = Boolean(current)
                    return (
                      <li key={item.id}>
                        <Link
                          href={item.href}
                          aria-current={current}
                          onClick={() => {
                            item.onNavigate?.()
                            setMenuOpenPath(null)
                          }}
                          className={cn(
                            'flex min-h-14 w-full items-center justify-between gap-3 py-2 text-[18px] font-medium text-[#173c2d] transition-colors hover:text-[#215c3f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]',
                            active && 'font-semibold text-[#215c3f]',
                          )}
                        >
                          <span className="inline-flex items-center gap-3">
                            <Icon
                              aria-hidden="true"
                              className={cn(
                                'size-5 shrink-0',
                                active ? 'text-[#215c3f]' : 'text-[#536356]',
                              )}
                            />
                            <span>{item.label}</span>
                          </span>
                          {active && (
                            <span
                              aria-hidden="true"
                              className="size-2 rounded-full bg-[#215c3f]"
                            />
                          )}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}
