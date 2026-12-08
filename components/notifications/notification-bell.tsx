'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { Bell, CheckCheck, ChevronRight, Sparkles } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const BELL_POPOVER_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 30,
  mass: 0.75,
}

const BELL_TAP_SPRING = {
  type: 'spring' as const,
  stiffness: 500,
  damping: 26,
}

export interface PortalNotificationItem {
  id: string
  title: string
  description: string
  href?: string
  tone?: 'info' | 'warning' | 'success'
  timeLabel?: string
}

interface NotificationBellProps {
  items: PortalNotificationItem[]
  portalKey: 'seeker' | 'host' | 'admin'
  align?: 'left' | 'right'
  tone?: 'dark' | 'light'
  layout?: 'icon' | 'row'
  rowLabel?: string
  className?: string
}

const STORAGE_PREFIX = 'worq:notifications-read:'

const TONE_DOT: Record<NonNullable<PortalNotificationItem['tone']>, string> = {
  info: 'bg-primary',
  warning: 'bg-brass',
  success: 'bg-emerald-500',
}

/**
 * Shared NotificationBell dropdown for Seeker, Host, and Administrator portals.
 * Keeps users informed of live role updates (holds, verifications, moderation)
 * with a non-blank empty state and per-portal read tracking.
 */
export function NotificationBell({
  items,
  portalKey,
  align = 'right',
  tone = 'dark',
  layout = 'icon',
  rowLabel = 'Notifications',
  className,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false)
  const [ringKey, setRingKey] = useState(0)
  const [readIds, setReadIds] = useState<string[]>([])
  const [coords, setCoords] = useState<{
    top: number
    left: number
    width: number
  } | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const focusedOnOpenRef = useRef(false)
  const shouldReduceMotion = useReducedMotion()

  useEffect(() => {
    let frame = 0
    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${portalKey}`)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((v): v is string => typeof v === 'string')
          frame = requestAnimationFrame(() => setReadIds(valid))
        }
      }
    } catch {
      // Ignore storage errors in restricted environments.
    }
    return () => {
      if (frame) cancelAnimationFrame(frame)
    }
  }, [portalKey])

  useEffect(() => {
    if (!open) {
      focusedOnOpenRef.current = false
      return
    }

    const updateCoords = () => {
      if (!containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const preferredWidth = window.innerWidth >= 640 ? 384 : 320
      const width = Math.min(preferredWidth, window.innerWidth - 24)
      const top = Math.max(8, Math.min(window.innerHeight - 260, rect.bottom + 8))
      const rawLeft = align === 'right' ? rect.right - width : rect.left
      const left = Math.max(12, Math.min(window.innerWidth - width - 12, rawLeft))
      setCoords({ top, left, width })
    }

    const frame = window.requestAnimationFrame(updateCoords)

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!panelRef.current || !panelRef.current.contains(target))
      ) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    window.addEventListener('resize', updateCoords)
    window.addEventListener('scroll', updateCoords, true)
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', updateCoords)
      window.removeEventListener('scroll', updateCoords, true)
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, align])

  useEffect(() => {
    if (!open || !coords || focusedOnOpenRef.current) return
    focusedOnOpenRef.current = true
    const frame = window.requestAnimationFrame(() => {
      panelRef.current?.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [open, coords])

  const persistReadIds = (next: string[]) => {
    setReadIds(next)
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${portalKey}`, JSON.stringify(next))
    } catch {
      // Ignore storage errors.
    }
  }

  const readSet = new Set(readIds)
  const unreadCount = items.filter((item) => !readSet.has(item.id)).length

  const markRead = (id: string) => {
    if (readSet.has(id)) return
    persistReadIds([...readIds, id])
  }

  const markAllRead = () => {
    const merged = Array.from(new Set([...readIds, ...items.map((item) => item.id)]))
    persistReadIds(merged)
  }

  const isLight = tone === 'light'
  const isRow = layout === 'row'

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={containerRef}
        className={cn('relative shrink-0', isRow && 'w-full', className)}
      >
        {isRow ? (
          <Button
            ref={triggerRef}
            type="button"
            variant="ghost"
            aria-expanded={open}
            aria-haspopup="true"
            onClick={() => {
              setRingKey((k) => k + 1)
              setOpen((prev) => !prev)
            }}
            onMouseEnter={() => {
              if (!shouldReduceMotion) setRingKey((k) => k + 1)
            }}
            className={cn(
              'min-h-[48px] w-full justify-between rounded-[10px] px-3 py-2.5 text-[13px] font-medium text-[#f8f9f3]/85 shadow-none transition-colors hover:bg-white/8 hover:text-[#f8f9f3] focus-visible:ring-[#e7cb83]',
              open && 'bg-white/10 text-[#f8f9f3]',
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <motion.span
                key={ringKey}
                aria-hidden="true"
                style={{ transformOrigin: '50% 15%' }}
                animate={
                  shouldReduceMotion || ringKey === 0
                    ? undefined
                    : { rotate: [0, -16, 15, -10, 8, -3, 0] }
                }
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.55, ease: 'easeOut' }
                }
                className="inline-flex shrink-0 items-center justify-center"
              >
                <Bell aria-hidden="true" className="size-4 text-[#e7cb83]" />
              </motion.span>
              <span className="truncate">{rowLabel}</span>
            </span>
            <span className="sr-only">
              {unreadCount > 0 ? ` (${unreadCount} unread)` : ''}
            </span>
            {unreadCount > 0 ? (
              <span
                aria-hidden="true"
                className="rounded-full bg-[#e7cb83] px-2 py-0.5 font-mono text-xs font-bold text-[#173c2d] tabular-nums"
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            ) : null}
          </Button>
        ) : (
          <motion.div
            whileHover={shouldReduceMotion ? undefined : { scale: 1.04 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
            transition={BELL_TAP_SPRING}
            className="inline-flex"
          >
            <Button
              ref={triggerRef}
              type="button"
              variant="outline"
              size="icon"
              aria-expanded={open}
              aria-haspopup="true"
              onClick={() => {
                setRingKey((k) => k + 1)
                setOpen((prev) => !prev)
              }}
              onMouseEnter={() => {
                if (!shouldReduceMotion) setRingKey((k) => k + 1)
              }}
              className={cn(
                // Fixed px, not Button's rem-based size-12, so the bell stays 48 x 48 px in the
                // 72 px top bar at 200% text (SRS §3.2.2).
                'relative size-[48px] min-h-[48px] min-w-[48px] transition-colors',
                isLight
                  ? 'rounded-[10px] border-[#173c2d]/20 bg-white text-[#173c2d] shadow-none hover:border-[#215c3f] hover:bg-[#eff4e8] hover:text-[#173c2d] focus-visible:border-[#215c3f] focus-visible:ring-[#215c3f] focus-visible:ring-offset-[#f8f9f3]'
                  : 'rounded-xl border-white/20 bg-white/8 text-white hover:border-brass/70 hover:bg-white/15 hover:text-white focus-visible:border-brass focus-visible:ring-brass focus-visible:ring-offset-sidebar',
                open &&
                  (isLight
                    ? 'border-[#215c3f] bg-[#eff4e8]'
                    : 'border-brass/70 bg-white/15'),
              )}
            >
              <motion.span
                key={ringKey}
                aria-hidden="true"
                style={{ transformOrigin: '50% 15%' }}
                animate={
                  shouldReduceMotion || ringKey === 0
                    ? undefined
                    : { rotate: [0, -16, 15, -10, 8, -3, 0] }
                }
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.55, ease: 'easeOut' }
                }
                className="inline-flex items-center justify-center"
              >
                <Bell
                  aria-hidden="true"
                  className={cn(
                    'size-4.5 shrink-0',
                    isLight ? 'text-[#173c2d]' : 'text-brass',
                  )}
                />
              </motion.span>
              <span className="sr-only">
                {unreadCount > 0
                  ? `Notifications (${unreadCount} unread)`
                  : 'Notifications'}
              </span>
              <AnimatePresence>
                {unreadCount > 0 && (
                  <motion.span
                    key="unread-badge"
                    aria-hidden="true"
                    initial={
                      shouldReduceMotion ? { opacity: 1 } : { scale: 0.4, opacity: 0 }
                    }
                    animate={{ scale: 1, opacity: 1 }}
                    exit={
                      shouldReduceMotion ? { opacity: 0 } : { scale: 0.4, opacity: 0 }
                    }
                    transition={BELL_TAP_SPRING}
                    className={cn(
                      'absolute -top-1 -right-1 flex min-h-5 min-w-5 items-center justify-center rounded-full px-1 font-mono text-[10px] leading-none font-bold shadow-xs ring-2',
                      isLight
                        ? 'bg-[#215c3f] text-[#f8f9f3] ring-[#f8f9f3]'
                        : 'bg-brass text-brass-foreground ring-sidebar',
                    )}
                  >
                    {/* Two pulses, about 4.8 s in all, then still: WCAG 2.2.2 lets
                        motion under 5 s run without a pause control. The key
                        replays it when the unread count changes. */}
                    {!open && !shouldReduceMotion && (
                      <motion.span
                        key={unreadCount}
                        aria-hidden="true"
                        animate={{ scale: [1, 1.55], opacity: [0.5, 0] }}
                        transition={{
                          duration: 2,
                          repeat: 1,
                          repeatDelay: 0.8,
                          ease: 'easeOut',
                        }}
                        className={cn(
                          'pointer-events-none absolute inset-0 rounded-full',
                          isLight ? 'bg-[#215c3f]' : 'bg-brass',
                        )}
                      />
                    )}
                    <span className="relative">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  </motion.span>
                )}
              </AnimatePresence>
            </Button>
          </motion.div>
        )}

        {typeof document !== 'undefined' &&
          createPortal(
            <AnimatePresence>
              {open && coords && (
                <motion.div
                  key="notification-panel"
                  ref={panelRef}
                  tabIndex={-1}
                  role="region"
                  aria-label="Portal notifications"
                  initial={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -8, scale: 0.96 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -6, scale: 0.97 }
                  }
                  transition={shouldReduceMotion ? { duration: 0 } : BELL_POPOVER_SPRING}
                  style={{
                    top: coords.top,
                    left: coords.left,
                    width: coords.width,
                    transformOrigin: align === 'right' ? 'top right' : 'top left',
                  }}
                  className={cn(
                    'fixed z-[60] overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-hero outline-none focus-visible:ring-2',
                    isLight
                      ? 'border-[#173c2d]/16 focus-visible:ring-[#215c3f]'
                      : 'border-border focus-visible:ring-brass',
                  )}
                >
                  <div
                    className={cn(
                      'flex items-center justify-between gap-2 border-b px-4 py-3',
                      isLight
                        ? 'border-[#173c2d]/12 bg-[#f8f9f3] text-[#173c2d]'
                        : 'border-border/80 bg-sidebar text-sidebar-foreground',
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Bell
                        aria-hidden="true"
                        className={cn(
                          'size-4',
                          isLight ? 'text-[#215c3f]' : 'text-brass',
                        )}
                      />
                      <span
                        className={cn(
                          'font-heading text-sm font-semibold',
                          isLight ? 'text-[#173c2d]' : 'font-bold text-white',
                        )}
                      >
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 font-mono text-[10px] font-bold',
                            isLight
                              ? 'bg-[#e5eddc] text-[#173c2d]'
                              : 'bg-brass text-brass-foreground',
                          )}
                        >
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {items.length > 0 && unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className={cn(
                          'inline-flex min-h-9 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none',
                          isLight
                            ? 'text-[#173c2d] hover:bg-[#e5eddc] focus-visible:ring-[#215c3f]'
                            : 'text-white/80 hover:bg-white/10 hover:text-white focus-visible:ring-brass',
                        )}
                      >
                        <CheckCheck
                          aria-hidden="true"
                          className={cn(
                            'size-3.5',
                            isLight ? 'text-[#215c3f]' : 'text-brass',
                          )}
                        />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto p-2">
                    {items.length === 0 ? (
                      <div className="flex flex-col items-center justify-center rounded-xl bg-surface-subtle/75 px-4 py-7 text-center">
                        <div className="mb-2.5 flex size-10 items-center justify-center rounded-full bg-secondary text-primary">
                          <Sparkles aria-hidden="true" className="size-4.5" />
                        </div>
                        <p className="font-heading text-sm font-semibold text-foreground">
                          You&apos;re all caught up
                        </p>
                      </div>
                    ) : (
                      <ul className="space-y-1">
                        {items.map((item, idx) => {
                          const isUnread = !readSet.has(item.id)
                          const dotClass = TONE_DOT[item.tone ?? 'info']

                          const content = (
                            <div
                              className={cn(
                                'flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors',
                                isUnread
                                  ? 'bg-secondary/55 hover:bg-secondary/80'
                                  : 'hover:bg-surface-subtle',
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'mt-1.5 size-2 shrink-0 rounded-full',
                                  isUnread ? dotClass : 'bg-border',
                                )}
                              />
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-xs font-semibold wrap-anywhere text-foreground">
                                    {item.title}
                                  </p>
                                  {item.timeLabel && (
                                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                                      {item.timeLabel}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs leading-relaxed wrap-anywhere text-muted-foreground">
                                  {item.description}
                                </p>
                              </div>
                              {item.href && (
                                <ChevronRight
                                  aria-hidden="true"
                                  className="mt-1 size-4 shrink-0 text-muted-foreground"
                                />
                              )}
                            </div>
                          )

                          return (
                            <motion.li
                              key={item.id}
                              initial={
                                shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 4 }
                              }
                              animate={{ opacity: 1, y: 0 }}
                              transition={
                                shouldReduceMotion
                                  ? { duration: 0 }
                                  : {
                                      duration: 0.2,
                                      delay: Math.min(idx * 0.03, 0.18),
                                      ease: [0.22, 1, 0.36, 1],
                                    }
                              }
                            >
                              {item.href ? (
                                <Link
                                  href={item.href}
                                  onClick={() => {
                                    markRead(item.id)
                                    setOpen(false)
                                  }}
                                  className="block rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                  {content}
                                </Link>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => markRead(item.id)}
                                  className="w-full rounded-xl text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                  {content}
                                </button>
                              )}
                            </motion.li>
                          )
                        })}
                      </ul>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>,
            document.body,
          )}
      </div>
    </MotionConfig>
  )
}
