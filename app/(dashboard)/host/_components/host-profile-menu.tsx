'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { Building2, Compass, LogOut } from 'lucide-react'

import { LogoutButton } from '@/components/auth/logout-button'
import { cn } from '@/lib/utils'

import { HOST_INTERACTIVE_SPRING } from './host-motion'

interface HostProfileMenuProps {
  displayName: string
  email: string | null
  roleLabel: string
  avatarUrl?: string | null
}

/**
 * Light Worq Host Profile popover menu (STORY-05, STORY-17, D-031, D-100):
 * Matches SeekerProfileDialog's 48px circular sage avatar trigger and hairline
 * popover surface with Framer Motion AnimatePresence transitions.
 */
export function HostProfileMenu({
  displayName,
  email,
  roleLabel,
  avatarUrl = null,
}: HostProfileMenuProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const shouldReduceMotion = useReducedMotion()

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: PointerEvent) {
      if (document.querySelector('[role="alertdialog"], [role="dialog"]')) {
        return
      }
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (document.querySelector('[role="alertdialog"], [role="dialog"]')) {
        return
      }
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const initial = displayName.charAt(0).toUpperCase()

  return (
    <MotionConfig reducedMotion="user">
      <div ref={containerRef} className="relative shrink-0">
        <button
          ref={triggerRef}
          type="button"
          aria-label={`Open profile menu for ${displayName}`}
          title={displayName}
          aria-expanded={open}
          aria-haspopup="true"
          onClick={() => setOpen((prev) => !prev)}
          className={cn(
            'relative flex size-[48px] shrink-0 items-center justify-center rounded-full border border-[#173c2d]/22 bg-[#e5eddc] text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#ddebcc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]',
            open && 'border-[#215c3f] bg-[#ddebcc]',
          )}
        >
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={`${displayName} avatar`}
              className="size-full rounded-full object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="font-heading text-sm font-semibold text-[#173c2d]"
            >
              {initial}
            </span>
          )}
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              key="host-profile-popover"
              role="region"
              aria-label="Host account menu"
              initial={
                shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }
              }
              transition={shouldReduceMotion ? { duration: 0 } : HOST_INTERACTIVE_SPRING}
              className="absolute top-full right-0 z-50 mt-2 max-h-[82vh] w-[min(90vw,20rem)] origin-top-right overflow-y-auto rounded-[20px] border border-[#173c2d]/16 bg-white shadow-hero"
            >
              <div className="p-2.5">
                <div className="flex flex-col items-center rounded-[14px] border border-[#173c2d]/12 bg-[#f8f9f3] px-4 py-5 text-center">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt={`${displayName} avatar`}
                      className="size-16 rounded-full border border-[#173c2d]/20 object-cover"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex size-16 items-center justify-center rounded-full bg-[#215c3f] font-heading text-xl font-semibold text-[#f8f9f3]"
                    >
                      {initial}
                    </div>
                  )}
                  <p className="mt-3 font-heading text-base font-semibold wrap-anywhere text-[#173c2d]">
                    {displayName}
                  </p>
                  {email && (
                    <p className="mt-0.5 text-[13px] wrap-anywhere text-[#3c4d41]">
                      {email}
                    </p>
                  )}
                  <span className="mt-2.5 inline-flex items-center rounded-[8px] border border-[#215c3f]/22 bg-[#e5eddc] px-2.5 py-0.5 font-mono text-[13px] font-medium text-[#173c2d]">
                    {roleLabel}
                  </span>
                </div>

                <div className="mt-2 space-y-0.5">
                  <Link
                    href="/host/spaces"
                    onClick={() => setOpen(false)}
                    className="flex min-h-12 w-full items-center gap-3 rounded-[10px] px-3 py-2 text-[14px] font-medium text-[#173c2d] transition-colors hover:bg-[#eff4e8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
                  >
                    <Building2
                      aria-hidden="true"
                      className="size-4 shrink-0 text-[#215c3f]"
                    />
                    <span>Your Spaces</span>
                  </Link>
                  <Link
                    href="/spaces"
                    onClick={() => setOpen(false)}
                    className="flex min-h-12 w-full items-center gap-3 rounded-[10px] px-3 py-2 text-[14px] font-medium text-[#173c2d] transition-colors hover:bg-[#eff4e8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
                  >
                    <Compass
                      aria-hidden="true"
                      className="size-4 shrink-0 text-[#215c3f]"
                    />
                    <span>Discovery map</span>
                  </Link>
                </div>

                <div className="my-2 border-t border-[#173c2d]/12" />

                <LogoutButton
                  variant="ghost"
                  size="default"
                  className="h-auto min-h-12 w-full justify-start gap-3 rounded-[10px] px-3 py-2 text-[14px] font-medium text-[#7a1a12] hover:bg-[#fdf3f2] hover:text-[#7a1a12]"
                >
                  <LogOut aria-hidden="true" className="size-4 shrink-0" />
                  <span>Log out</span>
                </LogoutButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
