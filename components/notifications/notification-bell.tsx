'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { Bell, CheckCheck, ChevronRight, Sparkles } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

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
  compact?: boolean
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
  compact = false,
  className,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false)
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

  return (
    <div ref={containerRef} className={cn('relative shrink-0', className)}>
      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        size="icon"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'relative min-h-12 min-w-12 rounded-xl border-white/20 bg-white/8 text-white transition-colors hover:border-brass/70 hover:bg-white/15 hover:text-white focus-visible:border-brass focus-visible:ring-brass focus-visible:ring-offset-sidebar',
          compact && 'size-12',
        )}
      >
        <Bell aria-hidden="true" className="size-4.5 shrink-0 text-brass" />
        <span className="sr-only">
          {unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
        </span>
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-brass px-1 font-mono text-[10px] leading-none font-bold text-brass-foreground shadow-xs ring-2 ring-sidebar"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Button>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={panelRef}
            tabIndex={-1}
            role="region"
            aria-label="Portal notifications"
            style={{
              top: coords.top,
              left: coords.left,
              width: coords.width,
            }}
            className="fixed z-[60] overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-hero outline-none focus-visible:ring-2 focus-visible:ring-brass"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border/80 bg-sidebar px-4 py-3 text-sidebar-foreground">
              <div className="flex items-center gap-2">
                <Bell aria-hidden="true" className="size-4 text-brass" />
                <span className="font-heading text-sm font-bold text-white">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-brass px-2 py-0.5 font-mono text-[10px] font-bold text-brass-foreground">
                    {unreadCount} new
                  </span>
                )}
              </div>
              {items.length > 0 && unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-brass focus-visible:outline-none"
                >
                  <CheckCheck aria-hidden="true" className="size-3.5 text-brass" />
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
                  <p className="mt-1 text-xs text-muted-foreground">
                    Updates about your holds, spaces, or moderation activity will appear
                    here.
                  </p>
                </div>
              ) : (
                <ul className="space-y-1">
                  {items.map((item) => {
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
                      <li key={item.id}>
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
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
